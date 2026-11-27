create function public.barber_set_working_hours(p_hours jsonb)
returns setof public.working_hours
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_barber() then
    raise exception 'NOT_AUTHORIZED';
  end if;

  if jsonb_typeof(coalesce(p_hours, '[]'::jsonb)) <> 'array' then
    raise exception 'HOURS_INVALID';
  end if;

  delete from public.working_hours where true;

  begin
    insert into public.working_hours (weekday, start_time, end_time)
    select (h ->> 'weekday')::smallint, (h ->> 'start_time')::time, (h ->> 'end_time')::time
    from jsonb_array_elements(coalesce(p_hours, '[]'::jsonb)) as h;
  exception
    when check_violation or not_null_violation or invalid_datetime_format or invalid_text_representation then
      raise exception 'HOURS_INVALID';
  end;

  if exists (
    select 1
    from public.working_hours a
    join public.working_hours b
      on a.weekday = b.weekday and a.id <> b.id
     and a.start_time < b.end_time and b.start_time < a.end_time
  ) then
    raise exception 'HOURS_OVERLAP';
  end if;

  return query select * from public.working_hours order by weekday, start_time;
end;
$$;

revoke execute on function public.barber_set_working_hours(jsonb) from public, anon;
grant execute on function public.barber_set_working_hours(jsonb) to authenticated;
