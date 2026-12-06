-- kept off settings because settings are readable without signing in
alter table public.profiles
  add column email_notifications  boolean not null default true,
  add column language             text check (language in ('it', 'en')),
  add column notification_email   text check (
    length(notification_email) <= 254 and notification_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  );

grant update (email_notifications, language, notification_email) on public.profiles to authenticated;
