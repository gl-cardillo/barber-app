-- customers keep seeing the name of a service they booked after the barber hides it
create policy "services: read own booked" on public.services
  for select to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.service_id = services.id and b.customer_id = auth.uid()
    )
  );
