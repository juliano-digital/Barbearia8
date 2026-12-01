insert into public.site_settings (
  id, business_name, primary_color, secondary_color, background_color,
  text_color, heading_font, body_font
)
values (
  'global', 'Fio Bruto Barbearia', '#00e6a0', '#b8f52a',
  '#080a09', '#f2f4f1', 'Oswald', 'Manrope'
)
on conflict (id) do nothing;

insert into public.pages (slug, name, title, seo_description, is_published, sort_order)
values
  ('inicio', 'Início', 'Barba e cabelo sem fórmula', 'Barbearia autoral especializada em cabelo e barba.', true, 0),
  ('sobre', 'A casa', 'Sobre a barbearia', 'Conheça a proposta e o cuidado da barbearia.', true, 1),
  ('servicos', 'Serviços', 'Serviços de cabelo e barba', 'Conheça os serviços e encontre o que combina com você.', true, 2),
  ('faq', 'Dúvidas', 'Perguntas frequentes', 'Respostas para as dúvidas mais comuns.', true, 3),
  ('contato', 'Contato', 'Agende seu horário', 'Fale com a barbearia e solicite um horário.', true, 4)
on conflict (slug) do nothing;

insert into public.services (
  slug, name, short_description, body, image_url, is_published, sort_order
)
values
  (
    'cabelo', 'Cabelo',
    'Corte desenhado para o seu formato, sua textura e seu jeito.',
    'Converse com o barbeiro sobre o corte que procura. O acabamento é adaptado ao seu cabelo, aos seus traços e à sua rotina.',
    'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=960&q=85',
    true, 0
  ),
  (
    'barba', 'Barba',
    'Desenho, volume e acabamento pensados para o seu rosto.',
    'Um atendimento dedicado ao desenho e ao acabamento da barba, alinhado ao formato do seu rosto e ao resultado que você procura.',
    'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=960&q=85',
    true, 1
  ),
  (
    'combo-completo', 'Combo completo',
    'Cabelo e barba no mesmo ritual. Você sai pronto por inteiro.',
    'Combine os cuidados de cabelo e barba em um único pedido. Os detalhes do horário são confirmados diretamente com a barbearia.',
    'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=960&q=85',
    true, 2
  )
on conflict (slug) do nothing;

insert into public.faqs (question, answer, category, sort_order, is_published)
values
  ('Como faço para marcar um horário?', 'Preencha seus dados na página de agendamento. A solicitação será enviada para a barbearia, que confirma o horário.', 'Agendamento', 0, true),
  ('Posso levar uma foto de referência?', 'Sim. A referência ajuda a conversa; o corte é ajustado ao seu cabelo, ao formato do rosto e ao resultado que você procura.', 'Serviços', 1, true),
  ('Posso agendar cabelo e barba juntos?', 'Sim. Escolha o combo completo na página de agendamento para pedir os dois serviços no mesmo atendimento.', 'Serviços', 2, true),
  ('Onde fica a barbearia?', 'O endereço será exibido aqui quando for informado nas configurações do painel administrativo.', 'Localização', 3, true)
on conflict do nothing;

insert into public.page_sections (
  page_id, section_key, component_type, content, sort_order, is_visible
)
select pages.id, section.section_key, section.component_type, section.content, section.sort_order, true
from public.pages
cross join (
  values
    ('hero', 'hero', '{"eyebrow":"BARBA & CABELO, SEM FÓRMULA","title":"SEU ESTILO.\nSEM PEDIR LICENÇA.","body":"Um corte que combina com você. Uma barba no seu desenho. Atendimento com atenção do primeiro papo ao último detalhe.","cta_label":"Marcar meu horário","cta_href":"/agendamento","image_url":"https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=2000&q=90"}'::jsonb, 0),
    ('services', 'service_grid', '{"title":"O ritual é seu. O cuidado é nosso.","body":"Sem corte pronto de catálogo. A gente conversa, entende o que você quer e trabalha cada detalhe até ficar com a sua cara."}'::jsonb, 1),
    ('about', 'text', '{"title":"Mais que passar a máquina. É entender quem senta.","body":"Aqui, o espelho não dita regra. O papo abre espaço para descobrir o que combina com sua rotina, seu cabelo e seu jeito de chegar.","image_url":"https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=1200&q=85"}'::jsonb, 2),
    ('testimonials', 'testimonials', '{"title":"O resultado fala quando é de verdade."}'::jsonb, 3),
    ('faq', 'faq', '{"title":"Na dúvida? Chama no papo."}'::jsonb, 4),
    ('final-cta', 'cta', '{"title":"Pronto pra mudar o corte?","body":"Conta pra gente o que você quer. O próximo passo acontece no WhatsApp, sem compromisso.","button_label":"Pedir meu horário","button_href":"/agendamento"}'::jsonb, 5)
) as section(section_key, component_type, content, sort_order)
where pages.slug = 'inicio'
on conflict (page_id, section_key) do nothing;

insert into public.page_sections (
  page_id, section_key, component_type, content, sort_order, is_visible
)
select pages.id, 'intro', 'text',
  '{"title":"Seu estilo, suas regras.","body":"Uma conversa antes da tesoura, atenção aos detalhes e um resultado pensado para você."}'::jsonb,
  0, true
from public.pages
where pages.slug = 'sobre'
on conflict (page_id, section_key) do nothing;
