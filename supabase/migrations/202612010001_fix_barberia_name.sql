update public.site_settings
set business_name = 'BARBEARIA'
where lower(trim(business_name)) in ('barber', 'barbe');
