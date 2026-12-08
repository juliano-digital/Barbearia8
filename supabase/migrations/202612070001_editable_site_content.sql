alter table public.site_settings
  add column if not exists global_content jsonb not null default
  '{
    "brand_tagline":"BARBEARIA AUTORAL",
    "header_navigation":[
      {"label":"Início","href":"/"},
      {"label":"Serviços","href":"/servicos"},
      {"label":"Loja","href":"/loja"},
      {"label":"Dúvidas","href":"/faq"},
      {"label":"Meus horários","href":"/meushorarios"},
      {"label":"Agendamento","href":"/agendamento"}
    ],
    "mobile_navigation":[
      {"label":"Início","href":"/"},
      {"label":"Serviços","href":"/servicos"},
      {"label":"Agendar","href":"/agendamento"},
      {"label":"Loja","href":"/loja"},
      {"label":"Horários","href":"/meushorarios"}
    ],
    "footer_tagline":"Tradição, estilo e precisão em cada corte.",
    "footer_visit_title":"Visite a barbearia",
    "footer_map_label":"Como chegar",
    "footer_hours_title":"Horários",
    "booking_opening_time":"09:00",
    "booking_closing_time":"18:00",
    "booking_working_days":[1,2,3,4,5],
    "footer_contact_title":"Contato",
    "footer_navigation_title":"Navegação",
    "footer_navigation":[
      {"label":"Início","href":"/"},
      {"label":"Serviços","href":"/servicos"},
      {"label":"Loja","href":"/loja"},
      {"label":"Dúvidas","href":"/faq"},
      {"label":"Meus horários","href":"/meushorarios"}
    ],
    "legal_navigation":[
      {"label":"Política de Privacidade","href":"/pagina/politica-de-privacidade"},
      {"label":"Termos de Uso","href":"/pagina/termos-de-uso"}
    ],
    "footer_booking_label":"Agendar horário",
    "footer_booking_href":"/agendamento",
    "business_registration":"",
    "footer_credit_label":"Desenvolvido por",
    "footer_credit_name":"Juliano / DevLocal",
    "footer_credit_url":"https://juliano.appmodelo.com",
    "footer_credit_whatsapp":"5551993667248",
    "footer_credit_phone_label":"(51) 99366-7248"
  }'::jsonb;

update public.site_settings
set global_content = '{
  "brand_tagline":"BARBEARIA AUTORAL",
  "header_navigation":[
    {"label":"Início","href":"/"},
    {"label":"Serviços","href":"/servicos"},
    {"label":"Loja","href":"/loja"},
    {"label":"Dúvidas","href":"/faq"},
    {"label":"Meus horários","href":"/meushorarios"},
    {"label":"Agendamento","href":"/agendamento"}
  ],
  "mobile_navigation":[
    {"label":"Início","href":"/"},
    {"label":"Serviços","href":"/servicos"},
    {"label":"Agendar","href":"/agendamento"},
    {"label":"Loja","href":"/loja"},
    {"label":"Horários","href":"/meushorarios"}
  ],
  "footer_tagline":"Tradição, estilo e precisão em cada corte.",
  "footer_visit_title":"Visite a barbearia",
  "footer_map_label":"Como chegar",
  "footer_hours_title":"Horários",
  "booking_opening_time":"09:00",
  "booking_closing_time":"18:00",
  "booking_working_days":[1,2,3,4,5],
  "footer_contact_title":"Contato",
  "footer_navigation_title":"Navegação",
  "footer_navigation":[
    {"label":"Início","href":"/"},
    {"label":"Serviços","href":"/servicos"},
    {"label":"Loja","href":"/loja"},
    {"label":"Dúvidas","href":"/faq"},
    {"label":"Meus horários","href":"/meushorarios"}
  ],
  "legal_navigation":[
    {"label":"Política de Privacidade","href":"/pagina/politica-de-privacidade"},
    {"label":"Termos de Uso","href":"/pagina/termos-de-uso"}
  ],
  "footer_booking_label":"Agendar horário",
  "footer_booking_href":"/agendamento",
  "business_registration":"",
  "footer_credit_label":"Desenvolvido por",
  "footer_credit_name":"Juliano / DevLocal",
  "footer_credit_url":"https://juliano.appmodelo.com",
  "footer_credit_whatsapp":"5551993667248",
  "footer_credit_phone_label":"(51) 99366-7248"
}'::jsonb || global_content
where id = 'global';

insert into public.pages (slug, name, title, seo_description, is_published, sort_order)
values
  ('loja', 'Loja', 'Loja', 'Produtos selecionados para sua rotina de cuidados.', true, 5),
  ('meushorarios', 'Meus horários', 'Meus horários', 'Consulte os agendamentos feitos neste navegador.', true, 6)
on conflict (slug) do nothing;

insert into public.page_sections (page_id, section_key, component_type, content, sort_order, is_visible)
select pages.id, section.section_key, section.component_type, section.content, section.sort_order, true
from public.pages
join (
  values
    ('inicio', 'hero', 'hero', '{"eyebrow":"FIO BRUTO BARBEARIA","title":"SEU ESTILO.\nDO SEU JEITO.","body":"Mais que um corte: um momento para renovar o visual com técnica, personalidade e atenção a cada detalhe.","cta_label":"Agende seu horário","cta_href":"/agendamento","secondary_cta_label":"Conheça os serviços","secondary_cta_href":"/servicos","image_url":"","image_alt":"Barbeiro atendendo um cliente","note":"SEU PRÓXIMO VISUAL COMEÇA AQUI","stamp_first_line":"ESTILO","stamp_second_line":"PRÓPRIO","scroll_label":"CONHEÇA A FIO BRUTO"}'::jsonb, 0),
    ('inicio', 'ticker', 'text', '{"aria_label":"A identidade da barbearia","items":["TÉCNICA","PERSONALIDADE","ATENÇÃO A CADA DETALHE","OFERTAS DA CASA","PROMOÇÕES ESPECIAIS","AGENDE E CONFIRA"]}'::jsonb, 1),
    ('inicio', 'about', 'text', '{"eyebrow":"BEM-VINDO À FIO BRUTO","title":"Precisão técnica com atendimento de alto nível — do jeito que seu tempo merece.","body":"A Fio Bruto é uma barbearia para quem valoriza autenticidade. Um ambiente acolhedor, atendimento próximo e uma experiência que começa na chegada.","image_url":"","image_alt":"Interior e ferramentas de uma barbearia","image_caption":"FIO BRUTO / ESTILO COM IDENTIDADE","cta_label":"EXPLORE A BARBEARIA","cta_href":"/servicos"}'::jsonb, 2),
    ('inicio', 'services', 'service_grid', '{"eyebrow":"SERVIÇOS","title":"O ritual é seu. O cuidado é nosso.","body":"Sem corte pronto de catálogo. A gente conversa, entende o que você quer e trabalha cada detalhe até ficar com a sua cara.","cta_label":"Ver todos os serviços","cta_href":"/servicos"}'::jsonb, 3),
    ('inicio', 'testimonials', 'testimonials', '{"eyebrow":"QUEM JÁ SENTOU NA CADEIRA","title":"O resultado fala quando é de verdade."}'::jsonb, 4),
    ('inicio', 'faq', 'faq', '{"eyebrow":"DÚVIDAS","title":"Na dúvida? Chama no papo.","cta_label":"Ver todas as perguntas","cta_href":"/faq"}'::jsonb, 5),
    ('inicio', 'final-cta', 'cta', '{"eyebrow":"SEU PRÓXIMO VISUAL","title":"Pronto pra mudar o corte?","body":"Conta pra gente o que você quer. O próximo passo acontece no agendamento, sem compromisso.","button_label":"Pedir meu horário","button_href":"/agendamento"}'::jsonb, 6),
    ('sobre', 'intro', 'text', '{"eyebrow":"A CASA","title":"Seu estilo, suas regras.","body":"Uma conversa antes da tesoura, atenção aos detalhes e um resultado pensado para você.","section_eyebrow":"NOSSA ESSÊNCIA","section_title":"Mais que passar a máquina. É entender quem senta.","paragraph_one":"A Fio Bruto é uma barbearia autoral dedicada a cabelo e barba, com atendimento direto, técnica e cuidado no acabamento.","paragraph_two":"O primeiro passo é entender o que você quer e como o corte precisa funcionar no seu dia a dia. Sem fórmula pronta e sem pressa no detalhe.","cta_label":"Conheça a casa","cta_href":"/agendamento"}'::jsonb, 0),
    ('servicos', 'intro', 'text', '{"eyebrow":"SERVIÇOS","title":"Técnica no detalhe. Estilo com identidade.","body":"Conheça os serviços da barbearia e encontre o cuidado que combina com você.","empty_label":"Nenhum serviço publicado no momento.","details_label":"DETALHES DO SERVIÇO","booking_label":"AGENDAR HORÁRIO","detail_eyebrow":"FEITO PARA VOCÊ","detail_heading":"{servico}, no seu desenho.","detail_cta_label":"Pedir meu horário"}'::jsonb, 0),
    ('faq', 'intro', 'text', '{"eyebrow":"DÚVIDAS","title":"O que você precisa saber.","body":"Encontre respostas para as perguntas mais comuns ou envie sua dúvida diretamente para a barbearia.","form_eyebrow":"FALE COM A GENTE","form_title":"Ficou com alguma dúvida?","form_body":"Preencha seus dados e escreva sua pergunta. Nossa equipe responderá pelo telefone informado.","name_label":"Nome","name_placeholder":"Seu nome","phone_label":"Telefone","phone_placeholder":"(51) 99999-9999","message_label":"Sua dúvida","message_placeholder":"Escreva sua pergunta aqui...","submit_label":"Enviar dúvida"}'::jsonb, 0),
    ('contato', 'intro', 'text', '{"eyebrow":"AGENDE SEU HORÁRIO","title":"Seu próximo corte começa com um horário reservado.","body":"Escolha o serviço, a data e um horário disponível. Sua reserva fica pendente até a confirmação da barbearia.","details_eyebrow":"RESERVE SEU MOMENTO","details_title":"Seu estilo merece atenção de verdade.","details_body":"Escolha seu serviço e reserve um horário disponível.","booking_intro":"Selecione o serviço, a data e o horário para reservar.","booking_button":"Reservar meu horário","whatsapp_label":"DÚVIDAS? CHAME NO WHATSAPP","privacy_note":"Seu horário será reservado como pendente até a confirmação da barbearia.","name_label":"Como podemos te chamar?","name_placeholder":"Seu nome","phone_label":"Qual seu WhatsApp?","phone_placeholder":"(51) 99999-9999","service_label":"Serviço desejado","service_placeholder":"Selecione o serviço","date_label":"Data","time_label":"Horário","note_label":"Observação","optional_label":"Opcional","note_placeholder":"Algum detalhe importante para o atendimento?"}'::jsonb, 0),
    ('loja', 'intro', 'text', '{"eyebrow":"LOJA FIO BRUTO","title":"Seu cuidado continua em casa.","body":"Acompanhe por aqui os produtos selecionados para completar sua rotina de cuidados.","section_eyebrow":"SELEÇÃO FIO BRUTO","section_title":"Cuide do seu estilo.","section_body":"Produtos para cabelo, barba e para vestir a identidade da casa.","empty_eyebrow":"CATÁLOGO","empty_title":"Nenhum produto por aqui, por enquanto.","empty_body":"Estamos preparando uma seleção especial para completar sua rotina de cuidados."}'::jsonb, 0),
    ('meushorarios', 'intro', 'text', '{"eyebrow":"SEUS AGENDAMENTOS","title":"Meus horários.","body":"Consulte os agendamentos feitos neste navegador usando o mesmo telefone informado na reserva.","form_eyebrow":"CONSULTA LOCAL","form_title":"Encontre seu horário","form_body":"Digite o celular usado ao agendar. A busca considera apenas as reservas guardadas neste navegador.","phone_label":"Celular com DDD","phone_placeholder":"(51) 99999-9999","submit_label":"Buscar horários","security_note":"Sem código SMS, isto não verifica a identidade: quem usar este navegador e souber o telefone poderá consultar a lista. Os horários não sincronizam com outros aparelhos e são removidos se os dados do navegador forem apagados.","results_found_label":"HORÁRIOS ENCONTRADOS","results_empty_label":"NENHUM HORÁRIO ENCONTRADO","empty_message":"Nenhum agendamento deste telefone foi salvo neste navegador.","booking_cta_label":"Agendar horário"}'::jsonb, 0)
) as section(page_slug, section_key, component_type, content, sort_order)
  on pages.slug = section.page_slug
on conflict (page_id, section_key) do update
set content = excluded.content || page_sections.content;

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
  v_opening_time time;
  v_closing_time time;
  v_working_days integer[];
  v_opening timestamp without time zone;
  v_closing timestamp without time zone;
begin
  if p_service is null or p_service not in ('cabelo', 'barba', 'combo-completo') then
    raise exception 'Serviço inválido';
  end if;

  select
    coalesce((global_content->>'booking_opening_time')::time, time '09:00'),
    coalesce((global_content->>'booking_closing_time')::time, time '18:00'),
    coalesce(
      array(select jsonb_array_elements_text(global_content->'booking_working_days')::integer),
      array[1, 2, 3, 4, 5]
    )
  into v_opening_time, v_closing_time, v_working_days
  from public.site_settings
  where id = 'global';
  v_opening_time := coalesce(v_opening_time, time '09:00');
  v_closing_time := coalesce(v_closing_time, time '18:00');
  v_working_days := coalesce(v_working_days, array[1, 2, 3, 4, 5]);

  if p_date is null
    or not (extract(isodow from p_date)::integer = any(v_working_days))
    or p_date < (now() at time zone 'America/Sao_Paulo')::date then
    return;
  end if;

  v_duration := case when p_service = 'combo-completo' then 60 else 30 end;
  v_opening := p_date + v_opening_time;
  v_closing := p_date + v_closing_time - make_interval(mins => v_duration);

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
  v_opening_time time;
  v_closing_time time;
  v_working_days integer[];
  v_opening timestamp without time zone;
  v_closing timestamp without time zone;
begin
  if p_service is null or p_service not in ('cabelo', 'barba', 'combo-completo') then
    raise exception 'Serviço inválido';
  end if;

  select
    coalesce((global_content->>'booking_opening_time')::time, time '09:00'),
    coalesce((global_content->>'booking_closing_time')::time, time '18:00'),
    coalesce(
      array(select jsonb_array_elements_text(global_content->'booking_working_days')::integer),
      array[1, 2, 3, 4, 5]
    )
  into v_opening_time, v_closing_time, v_working_days
  from public.site_settings
  where id = 'global';
  v_opening_time := coalesce(v_opening_time, time '09:00');
  v_closing_time := coalesce(v_closing_time, time '18:00');
  v_working_days := coalesce(v_working_days, array[1, 2, 3, 4, 5]);

  if p_date is null
    or not (extract(isodow from p_date)::integer = any(v_working_days))
    or p_date < (now() at time zone 'America/Sao_Paulo')::date then
    return;
  end if;

  v_duration := case when p_service = 'combo-completo' then 60 else 30 end;
  v_opening := p_date + v_opening_time;
  v_closing := p_date + v_closing_time - make_interval(mins => v_duration);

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
  v_opening_time time;
  v_closing_time time;
  v_working_days integer[];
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

  select
    coalesce((global_content->>'booking_opening_time')::time, time '09:00'),
    coalesce((global_content->>'booking_closing_time')::time, time '18:00'),
    coalesce(
      array(select jsonb_array_elements_text(global_content->'booking_working_days')::integer),
      array[1, 2, 3, 4, 5]
    )
  into v_opening_time, v_closing_time, v_working_days
  from public.site_settings
  where id = 'global';
  v_opening_time := coalesce(v_opening_time, time '09:00');
  v_closing_time := coalesce(v_closing_time, time '18:00');
  v_working_days := coalesce(v_working_days, array[1, 2, 3, 4, 5]);

  if p_date is null or p_time is null
    or not (extract(isodow from p_date)::integer = any(v_working_days))
    or p_date < (now() at time zone 'America/Sao_Paulo')::date
    or p_time < v_opening_time or p_time >= v_closing_time
    or extract(minute from p_time)::integer not in (0, 30)
    or extract(second from p_time) <> 0 then
    raise exception 'Escolha um horário válido dentro dos dias e do expediente configurados';
  end if;

  v_duration := case when p_service = 'combo-completo' then 60 else 30 end;
  v_service_name := case p_service
    when 'cabelo' then 'Cabelo'
    when 'barba' then 'Barba'
    else 'Combo completo'
  end;
  v_local_start := p_date + p_time;
  v_local_end := v_local_start + make_interval(mins => v_duration);

  if v_local_end > p_date + v_closing_time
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

revoke all on function public.get_booking_slots(date, text) from public;
grant execute on function public.get_booking_slots(date, text) to anon, authenticated;
revoke all on function public.get_available_booking_slots(date, text) from public;
grant execute on function public.get_available_booking_slots(date, text) to anon, authenticated;
revoke all on function public.reserve_booking(text, text, text, date, time, text) from public;
grant execute on function public.reserve_booking(text, text, text, date, time, text) to anon, authenticated;

