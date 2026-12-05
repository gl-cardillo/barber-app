export type Lang = 'it' | 'en'

export type NotificationKind =
  | 'booking_confirmed'
  | 'booking_moved'
  | 'booking_cancelled'
  | 'reminder'
  | 'barber_new'
  | 'barber_moved'
  | 'barber_cancelled'

export type Payload = {
  customer_name: string | null
  service_name: string | null
  starts_at: string
  ends_at: string
  old_starts_at: string | null
  cancel_reason: string | null
}

export type Shop = {
  shop_name: string
  shop_address: string | null
  shop_phone: string | null
  timezone: string
}

export type Email = { subject: string; text: string; html: string }

type Copy = { subject: string; heading: string; intro: string }

type Strings = {
  hello: (name: string) => string
  footer: (shop: string) => string
  kinds: Record<NotificationKind, (when: string, name: string) => Copy>
} & Record<
  'helloAnon' | 'service' | 'when' | 'before' | 'where' | 'phone' | 'customer' | 'reason' | 'open' | 'unknownCustomer' | 'footerBarber',
  string
>

const strings: Record<Lang, Strings> = {
  it: {
    hello: (name: string) => `Ciao ${name},`,
    helloAnon: 'Ciao,',
    service: 'Servizio',
    when: 'Quando',
    before: 'Prima',
    where: 'Dove',
    phone: 'Telefono',
    customer: 'Cliente',
    reason: 'Motivo',
    open: 'Apri l’app',
    unknownCustomer: 'Cliente',
    footer: (shop: string) => `Ricevi questa email perché hai una prenotazione da ${shop}.`,
    footerBarber: 'Avviso automatico dalla tua app di prenotazioni.',
    kinds: {
      booking_confirmed: (when: string): Copy => ({
        subject: `Appuntamento confermato: ${when}`,
        heading: 'Appuntamento confermato',
        intro: 'Ti aspettiamo. Se non puoi venire, cancella o sposta l’appuntamento dall’app.',
      }),
      booking_moved: (when: string): Copy => ({
        subject: `Appuntamento spostato: ${when}`,
        heading: 'Il tuo appuntamento è stato spostato',
        intro: 'Ecco il nuovo orario.',
      }),
      booking_cancelled: (when: string): Copy => ({
        subject: `Appuntamento cancellato: ${when}`,
        heading: 'Il tuo appuntamento è stato cancellato',
        intro: 'Ci scusiamo per il disagio. Puoi prenotare un altro orario dall’app.',
      }),
      reminder: (when: string): Copy => ({
        subject: `Promemoria: ${when}`,
        heading: 'Promemoria appuntamento',
        intro: 'Ti ricordiamo il tuo prossimo appuntamento. Se non puoi venire, cancellalo dall’app.',
      }),
      barber_new: (when: string, name: string): Copy => ({
        subject: `Nuova prenotazione: ${name}, ${when}`,
        heading: 'Nuova prenotazione',
        intro: `${name} ha prenotato un appuntamento.`,
      }),
      barber_moved: (when: string, name: string): Copy => ({
        subject: `Prenotazione spostata: ${name}, ${when}`,
        heading: 'Prenotazione spostata',
        intro: `${name} ha spostato il suo appuntamento.`,
      }),
      barber_cancelled: (when: string, name: string): Copy => ({
        subject: `Prenotazione cancellata: ${name}, ${when}`,
        heading: 'Prenotazione cancellata',
        intro: `${name} ha cancellato il suo appuntamento.`,
      }),
    },
  },
  en: {
    hello: (name: string) => `Hi ${name},`,
    helloAnon: 'Hi,',
    service: 'Service',
    when: 'When',
    before: 'Was',
    where: 'Where',
    phone: 'Phone',
    customer: 'Customer',
    reason: 'Reason',
    open: 'Open the app',
    unknownCustomer: 'A customer',
    footer: (shop: string) => `You are receiving this email because you have a booking with ${shop}.`,
    footerBarber: 'Automatic alert from your booking app.',
    kinds: {
      booking_confirmed: (when: string): Copy => ({
        subject: `Appointment confirmed: ${when}`,
        heading: 'Appointment confirmed',
        intro: 'See you then. If you can’t make it, cancel or move the appointment in the app.',
      }),
      booking_moved: (when: string): Copy => ({
        subject: `Appointment moved: ${when}`,
        heading: 'Your appointment has been moved',
        intro: 'Here is the new time.',
      }),
      booking_cancelled: (when: string): Copy => ({
        subject: `Appointment cancelled: ${when}`,
        heading: 'Your appointment has been cancelled',
        intro: 'Sorry for the inconvenience. You can book another time in the app.',
      }),
      reminder: (when: string): Copy => ({
        subject: `Reminder: ${when}`,
        heading: 'Appointment reminder',
        intro: 'A reminder of your upcoming appointment. If you can’t make it, please cancel it in the app.',
      }),
      barber_new: (when: string, name: string): Copy => ({
        subject: `New booking: ${name}, ${when}`,
        heading: 'New booking',
        intro: `${name} booked an appointment.`,
      }),
      barber_moved: (when: string, name: string): Copy => ({
        subject: `Booking moved: ${name}, ${when}`,
        heading: 'Booking moved',
        intro: `${name} moved their appointment.`,
      }),
      barber_cancelled: (when: string, name: string): Copy => ({
        subject: `Booking cancelled: ${name}, ${when}`,
        heading: 'Booking cancelled',
        intro: `${name} cancelled their appointment.`,
      }),
    },
  },
}

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

const formatWhen = (iso: string, lang: Lang, timeZone: string, long: boolean) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'it-IT', {
    weekday: long ? 'long' : 'short',
    day: 'numeric',
    month: long ? 'long' : 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(iso))

export function render(input: {
  kind: NotificationKind
  payload: Payload
  lang: Lang
  shop: Shop
  recipientName: string | null
  link: string | null
}): Email {
  const { kind, payload, lang, shop, link } = input
  const s = strings[lang]
  const toBarber = kind.startsWith('barber_')
  const customerName = payload.customer_name?.trim() || s.unknownCustomer
  const copy = s.kinds[kind](formatWhen(payload.starts_at, lang, shop.timezone, false), customerName)

  const rows: [string, string][] = []
  if (toBarber) rows.push([s.customer, customerName])
  if (payload.service_name) rows.push([s.service, payload.service_name])
  rows.push([s.when, formatWhen(payload.starts_at, lang, shop.timezone, true)])
  if (payload.old_starts_at) rows.push([s.before, formatWhen(payload.old_starts_at, lang, shop.timezone, true)])
  if (payload.cancel_reason?.trim()) rows.push([s.reason, payload.cancel_reason.trim()])
  if (!toBarber && shop.shop_address) rows.push([s.where, shop.shop_address])
  if (!toBarber && shop.shop_phone) rows.push([s.phone, shop.shop_phone])

  const firstName = input.recipientName?.trim().split(/\s+/)[0]
  const greeting = toBarber ? null : firstName ? s.hello(firstName) : s.helloAnon
  const footer = toBarber ? s.footerBarber : s.footer(shop.shop_name)

  const text = [
    copy.heading,
    '',
    greeting,
    copy.intro,
    '',
    ...rows.map(([label, value]) => `${label}: ${value}`),
    '',
    link ? `${s.open}: ${link}` : null,
    '',
    shop.shop_name,
    footer,
  ]
    .filter((line) => line !== null)
    .join('\n')

  const html = `<!doctype html>
<html lang="${lang}">
<body style="margin:0;padding:24px;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#171717">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px">
    <p style="margin:0 0 4px;font-size:14px;color:#525252">${escape(shop.shop_name)}</p>
    <h1 style="margin:0 0 16px;font-size:20px">${escape(copy.heading)}</h1>
    ${greeting ? `<p style="margin:0 0 8px">${escape(greeting)}</p>` : ''}
    <p style="margin:0 0 16px">${escape(copy.intro)}</p>
    <table style="width:100%;border-collapse:collapse;font-size:15px">
      ${rows
        .map(
          ([label, value]) =>
            `<tr><td style="padding:6px 12px 6px 0;color:#737373;vertical-align:top;white-space:nowrap">${escape(label)}</td><td style="padding:6px 0">${escape(value)}</td></tr>`,
        )
        .join('\n      ')}
    </table>
    ${
      link
        ? `<p style="margin:24px 0 0"><a href="${escape(link)}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600">${escape(s.open)}</a></p>`
        : ''
    }
  </div>
  <p style="max-width:480px;margin:16px auto 0;font-size:12px;color:#737373">${escape(footer)}</p>
</body>
</html>`

  return { subject: copy.subject, text, html }
}
