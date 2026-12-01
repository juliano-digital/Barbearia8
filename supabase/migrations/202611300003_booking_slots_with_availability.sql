create or replace function public.get_booking_slots(
  p_date date,
  p_service text
)
returns table (slot text, available boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_duration integer;
  v_opening timestamp without time zone;
  v_closing timestamp without time zone;
begin
  if p_service is null or p_service not in ('cabelo', 'barba', 'combo-completo') then
    raise exception 'Serviço inválido';
  end if;
  if p_date is null or extract(isodow from p_date) not between 1 and 5
    or p_date < (now() at time zone 'America/Sao_Paulo')::date then
    return;
  end if;

  v_duration := case when p_service = 'combo-completo' then 60 else 30 end;
  v_opening := p_date + time '09:00';
  v_closing := p_date + time '18:00' - make_interval(mins => v_duration);

  return query
  select
    to_char(candidate.local_start, 'HH24:MI'),
    not exists (
      select 1
      from public.bookings b
      where b.status in ('pending', 'confirmed')
        and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(
          candidate.local_start at time zone 'America/Sao_Paulo',
          (candidate.local_start + make_interval(mins => v_duration)) at time zone 'America/Sao_Paulo',
          '[)'
        )
    )
  from generate_series(v_opening, v_closing, interval '30 minutes') as candidate(local_start)
  where candidate.local_start > (now() at time zone 'America/Sao_Paulo')
  order by candidate.local_start;
end;
$$;

revoke all on function public.get_booking_slots(date, text) from public;
grant execute on function public.get_booking_slots(date, text) to anon, authenticated;
