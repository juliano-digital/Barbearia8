create extension if not exists btree_gist;

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 100),
  phone text not null check (length(trim(phone)) between 8 and 40),
  service text not null check (service in ('cabelo', 'barba', 'combo-completo')),
  service_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  duration_minutes integer not null check (duration_minutes in (30, 60)),
  note text check (note is null or length(trim(note)) <= 4000),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  check (
    (service = 'combo-completo' and duration_minutes = 60)
    or (service in ('cabelo', 'barba') and duration_minutes = 30)
  ),
  constraint bookings_no_active_overlap
    exclude using gist (
      tstzrange(starts_at, ends_at, '[)') with &&
    )
    where (status in ('pending', 'confirmed'))
);

create index bookings_starts_at_idx on public.bookings (starts_at);
revoke all on public.bookings from public, anon, authenticated;

update public.faqs
set answer = 'Na página de contato, escolha o serviço, a data e um horário disponível. A reserva fica pendente até a confirmação da barbearia.'
where question = 'Como faço para marcar um horário?'
  and answer = 'Preencha seus dados na página de contato. A solicitação será enviada para a barbearia, que confirma o horário.';

update public.faqs
set answer = 'Sim. Escolha o combo completo na página de contato e reserve um horário de 60 minutos.'
where question = 'Posso agendar cabelo e barba juntos?'
  and answer = 'Sim. Escolha o combo completo na página de contato para pedir os dois serviços no mesmo atendimento.';

alter table public.bookings enable row level security;

create policy "admins read bookings"
  on public.bookings for select to authenticated
  using ((select public.is_site_admin()));

grant select on public.bookings to authenticated;

create or replace function public.get_available_booking_slots(
  p_date date,
  p_service text
)
returns table (slot text)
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
  select to_char(candidate.local_start, 'HH24:MI')
  from generate_series(v_opening, v_closing, interval '30 minutes') as candidate(local_start)
  where candidate.local_start > (now() at time zone 'America/Sao_Paulo')
    and not exists (
      select 1
      from public.bookings b
      where b.status in ('pending', 'confirmed')
        and tstzrange(b.starts_at, b.ends_at, '[)') && tstzrange(
          candidate.local_start at time zone 'America/Sao_Paulo',
          (candidate.local_start + make_interval(mins => v_duration)) at time zone 'America/Sao_Paulo',
          '[)'
        )
    )
  order by candidate.local_start;
end;
$$;

create or replace function public.reserve_booking(
  p_name text,
  p_phone text,
  p_service text,
  p_date date,
  p_time time,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_duration integer;
  v_service_name text;
  v_local_start timestamp without time zone;
  v_local_end timestamp without time zone;
  v_booking_id uuid;
begin
  if p_name is null or length(trim(p_name)) not between 2 and 100 then
    raise exception 'Informe um nome entre 2 e 100 caracteres';
  end if;
  if p_phone is null or length(trim(p_phone)) not between 8 and 40 then
    raise exception 'Informe um telefone entre 8 e 40 caracteres';
  end if;
  if p_note is not null and length(trim(p_note)) > 4000 then
    raise exception 'A observação deve ter no máximo 4000 caracteres';
  end if;
  if p_service is null or p_service not in ('cabelo', 'barba', 'combo-completo') then
    raise exception 'Serviço inválido';
  end if;
  if p_date is null or p_time is null
    or extract(isodow from p_date) not between 1 and 5
    or p_date < (now() at time zone 'America/Sao_Paulo')::date
    or p_time < time '09:00' or p_time >= time '18:00'
    or extract(minute from p_time)::integer not in (0, 30)
    or extract(second from p_time) <> 0 then
    raise exception 'Escolha um horário válido de segunda a sexta, entre 9h e 18h';
  end if;

  v_duration := case when p_service = 'combo-completo' then 60 else 30 end;
  v_service_name := case p_service
    when 'cabelo' then 'Cabelo'
    when 'barba' then 'Barba'
    else 'Combo completo'
  end;
  v_local_start := p_date + p_time;
  v_local_end := v_local_start + make_interval(mins => v_duration);

  if v_local_end > p_date + time '18:00'
    or v_local_start <= (now() at time zone 'America/Sao_Paulo') then
    raise exception 'O horário escolhido está fora do expediente ou já passou';
  end if;

  insert into public.bookings (
    name, phone, service, service_name, starts_at, ends_at,
    duration_minutes, note, status
  )
  values (
    trim(p_name), trim(p_phone), p_service, v_service_name,
    v_local_start at time zone 'America/Sao_Paulo',
    v_local_end at time zone 'America/Sao_Paulo',
    v_duration, nullif(trim(p_note), ''), 'pending'
  )
  returning id into v_booking_id;

  return v_booking_id;
exception
  when exclusion_violation then
    raise exception 'Este horário acabou de ser reservado. Escolha outro horário.';
end;
$$;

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
  if p_status not in ('confirmed', 'cancelled') then
    raise exception 'Status de agendamento inválido';
  end if;

  update public.bookings
  set status = p_status
  where id = p_booking_id and status in ('pending', 'confirmed');

  if not found then
    raise exception 'Agendamento não encontrado ou já cancelado';
  end if;
end;
$$;

revoke all on function public.get_available_booking_slots(date, text) from public;
grant execute on function public.get_available_booking_slots(date, text) to anon, authenticated;
revoke all on function public.reserve_booking(text, text, text, date, time, text) from public;
grant execute on function public.reserve_booking(text, text, text, date, time, text) to anon, authenticated;
revoke all on function public.update_booking_status(uuid, text) from public, anon;
grant execute on function public.update_booking_status(uuid, text) to authenticated;