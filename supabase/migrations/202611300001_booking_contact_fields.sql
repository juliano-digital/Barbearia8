alter table public.contact_messages
  alter column email drop not null,
  alter column message drop not null;

drop policy if exists "visitors submit contact messages"
  on public.contact_messages;

create policy "visitors submit contact messages"
  on public.contact_messages for insert to anon, authenticated
  with check (
    status = 'new'
    and length(trim(name)) between 2 and 100
    and (email is null or length(trim(email)) between 5 and 254)
    and phone is not null
    and length(trim(phone)) between 8 and 40
    and (service is null or length(trim(service)) <= 120)
    and (message is null or length(trim(message)) between 5 and 4000)
  );
