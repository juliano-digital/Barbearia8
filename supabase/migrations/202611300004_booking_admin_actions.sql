create or replace function public.update_booking_status(
  p_booking_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_site_admin()) then
    raise exception 'Acesso administrativo necessário';
  end if;
  if p_status not in ('pending', 'confirmed', 'cancelled') then
    raise exception 'Status de agendamento inválido';
  end if;

  update public.bookings
  set status = p_status
  where id = p_booking_id;

  if not found then
    raise exception 'Agendamento não encontrado';
  end if;
end;
$$;

revoke all on function public.update_booking_status(uuid, text) from public, anon;
grant execute on function public.update_booking_status(uuid, text) to authenticated;

create or replace function public.delete_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_site_admin()) then
    raise exception 'Acesso administrativo necessário';
  end if;

  delete from public.bookings
  where id = p_booking_id;

  if not found then
    raise exception 'Agendamento não encontrado';
  end if;
end;
$$;

revoke all on function public.delete_booking(uuid) from public, anon;
grant execute on function public.delete_booking(uuid) to authenticated;
