create extension if not exists pg_net;

alter table public.notifications add column locked_until timestamptz;

-- skip locked keeps two overlapping runs from sending the same email
create function public.claim_notifications(p_limit int default 25)
returns setof public.notifications
language sql security definer set search_path = ''
as $$
  update public.notifications n
  set attempts = n.attempts + 1,
      locked_until = now() + interval '5 minutes'
  where n.id in (
    select id from public.notifications
    where sent_at is null
      and attempts < 5
      and (locked_until is null or locked_until < now())
    order by created_at
    limit p_limit
    for update skip locked
  )
  returning n.*;
$$;

revoke execute on function public.claim_notifications(int) from public, anon, authenticated;
grant execute on function public.claim_notifications(int) to service_role;

-- the function url and shared secret live in vault, so nothing is called until they are set
create function public.send_notifications_tick()
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_url    text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'notify_function_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'notify_secret';

  if v_url is null or v_secret is null then
    return;
  end if;

  if not exists (
    select 1 from public.notifications
    where sent_at is null and attempts < 5 and (locked_until is null or locked_until < now())
  ) then
    return;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
end;
$$;

revoke execute on function public.send_notifications_tick() from public, anon, authenticated;

select cron.schedule('send-notifications', '* * * * *', 'select public.send_notifications_tick()');
select cron.schedule('prune-notifications', '30 3 * * *', $$delete from public.notifications where created_at < now() - interval '90 days'$$);
