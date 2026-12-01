do $$
declare
  target_user_id uuid;
begin
  select id
  into target_user_id
  from auth.users
  where lower(email) = lower('barbearia8@gmail.com')
  limit 1;

  if target_user_id is null then
    raise exception 'Crie primeiro este usuário em Supabase Authentication > Users.';
  end if;

  insert into public.admin_users (user_id, role)
  values (target_user_id, 'owner')
  on conflict (user_id) do update
    set role = 'owner';
end;
$$;
