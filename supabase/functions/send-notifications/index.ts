import { createClient } from '@supabase/supabase-js'
import { render, type Email, type Lang, type NotificationKind, type Payload, type Shop } from './messages.ts'

type Notification = {
  id: string
  kind: NotificationKind
  booking_id: string | null
  recipient_id: string | null
  payload: Payload
  created_at: string
}

type Outcome = { status: 'sent' } | { status: 'skipped' | 'failed'; reason: string }

const env = (name: string) => Deno.env.get(name)?.trim() ?? ''

const supabase = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
})

const defaultLang: Lang = env('DEFAULT_LANGUAGE') === 'en' ? 'en' : 'it'
const appUrl = env('APP_URL').replace(/\/+$/, '')
const dryRun = env('NOTIFY_DRY_RUN') === 'true'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  const secret = env('NOTIFY_SECRET')
  if (!secret || req.headers.get('x-notify-secret') !== secret) return json({ error: 'forbidden' }, 403)
  if (!dryRun && (!env('RESEND_API_KEY') || !env('NOTIFY_FROM'))) {
    return json({ error: 'RESEND_API_KEY and NOTIFY_FROM must be set' }, 500)
  }

  const { data: claimed, error } = await supabase.rpc('claim_notifications', { p_limit: 25 })
  if (error) return json({ error: error.message }, 500)

  const rows = (claimed ?? []) as Notification[]
  if (rows.length === 0) return json({ sent: 0, skipped: 0, failed: 0 })

  const { data: shop, error: shopError } = await supabase
    .from('settings')
    .select('shop_name, shop_address, shop_phone, timezone')
    .single()
  if (shopError) return json({ error: shopError.message }, 500)

  const counts = { sent: 0, skipped: 0, failed: 0 }
  for (const row of rows) {
    const outcome = await deliver(row, shop as Shop).catch(
      (err): Outcome => ({ status: 'failed', reason: err instanceof Error ? err.message : String(err) }),
    )
    counts[outcome.status]++
    await supabase
      .from('notifications')
      .update(
        outcome.status === 'failed'
          ? { last_error: outcome.reason.slice(0, 500) }
          : {
              sent_at: new Date().toISOString(),
              locked_until: null,
              last_error: outcome.status === 'skipped' ? `skipped: ${outcome.reason}` : null,
            },
      )
      .eq('id', row.id)
  }

  return json(counts)
})

const maxAgeMs = 24 * 60 * 60 * 1000

type Recipient = {
  email: string | null
  full_name: string | null
  language: string | null
  email_notifications: boolean
  notification_email: string | null
}

const recipientColumns = 'email, full_name, language, email_notifications, notification_email'

async function deliver(row: Notification, shop: Shop): Promise<Outcome> {
  if (Date.now() - new Date(row.created_at).getTime() > maxAgeMs) return { status: 'skipped', reason: 'too old' }

  const recipient = row.recipient_id ? await customer(row.recipient_id) : await barber()
  if (!recipient) return { status: 'skipped', reason: 'no recipient' }
  if (!recipient.email_notifications) return { status: 'skipped', reason: 'turned off' }
  const to = recipient.notification_email ?? recipient.email
  if (!to) return { status: 'skipped', reason: 'no recipient email' }

  // a reminder may have been queued before the booking was moved or cancelled
  if (row.kind === 'reminder') {
    if (!row.booking_id) return { status: 'skipped', reason: 'booking gone' }
    const { data: booking, error } = await supabase
      .from('bookings')
      .select('status, starts_at')
      .eq('id', row.booking_id)
      .maybeSingle()
    if (error) throw error
    if (
      !booking ||
      booking.status !== 'booked' ||
      new Date(booking.starts_at).getTime() !== new Date(row.payload.starts_at).getTime() ||
      new Date(booking.starts_at).getTime() <= Date.now()
    ) {
      return { status: 'skipped', reason: 'booking changed' }
    }
  }

  const toBarber = row.kind.startsWith('barber_')
  const link = !appUrl
    ? null
    : toBarber && row.booking_id
      ? `${appUrl}/barber/bookings/${row.booking_id}`
      : `${appUrl}/app`

  const email = render({
    kind: row.kind,
    payload: row.payload,
    lang: recipient.language === 'en' || recipient.language === 'it' ? recipient.language : defaultLang,
    shop,
    recipientName: recipient.full_name,
    link,
  })

  await send(row.id, to, email)
  return { status: 'sent' }
}

async function customer(id: string): Promise<Recipient | null> {
  const { data, error } = await supabase.from('profiles').select(recipientColumns).eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

// the first barber with an address, preferring one set on the notifications page
async function barber(): Promise<Recipient | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(recipientColumns)
    .eq('role', 'barber')
    .or('notification_email.not.is.null,email.not.is.null')
    .order('notification_email', { nullsFirst: false })
    .order('created_at')
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

async function send(id: string, to: string, email: Email) {
  if (dryRun) {
    console.log(JSON.stringify({ dryRun: true, to, subject: email.subject, text: email.text }))
    return
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
      // a retry after a timeout must not send the same email twice
      'Idempotency-Key': id,
    },
    body: JSON.stringify({ from: env('NOTIFY_FROM'), to: [to], subject: email.subject, html: email.html, text: email.text }),
  })
  if (!res.ok) throw new Error(`resend ${res.status}: ${(await res.text()).slice(0, 300)}`)
}
