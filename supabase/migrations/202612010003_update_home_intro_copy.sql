update public.page_sections as ps
set content = jsonb_set(
  ps.content,
  '{title}',
  to_jsonb('Precisão técnica com atendimento de alto nível — do jeito que seu tempo merece.'::text),
  true
)
from public.pages as page
where ps.page_id = page.id
  and page.slug = 'inicio'
  and ps.section_key = 'about'
  and ps.content->>'title' = 'Mais que passar a máquina. É entender quem senta.';
