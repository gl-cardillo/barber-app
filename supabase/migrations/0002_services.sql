create table public.services (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (length(trim(name)) between 1 and 80),
  description       text check (length(description) <= 300),
  duration_minutes  int  not null check (duration_minutes between 5 and 480),
  price_cents       int  check (price_cents >= 0),
  active            boolean not null default true,
  sort_order        int  not null default 0,
  created_at        timestamptz not null default now()
);

create index services_sort_order_idx on public.services (sort_order);

alter table public.services enable row level security;

create policy "services: read active or barber" on public.services
  for select to authenticated
  using (active or public.is_barber());

create policy "services: barber manage" on public.services
  for all to authenticated
  using (public.is_barber()) with check (public.is_barber());

insert into public.services (name, duration_minutes, price_cents, sort_order) values
  ('Taglio',          30, 2000, 1),
  ('Barba',           20, 1000, 2),
  ('Taglio + barba',  45, 2500, 3),
  ('Taglio bambino',  20, 1500, 4);
