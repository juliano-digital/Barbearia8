alter table public.site_settings
  add column if not exists title_scale integer not null default 100
    check (title_scale between 80 and 120),
  add column if not exists description_scale integer not null default 100
    check (description_scale between 80 and 120);

alter table public.site_settings
  drop constraint if exists site_settings_heading_font_check,
  drop constraint if exists site_settings_body_font_check;

alter table public.site_settings
  add constraint site_settings_heading_font_check
    check (heading_font in (
      'Oswald', 'Manrope', 'Inter', 'Montserrat', 'Playfair Display',
      'Lora', 'Roboto', 'Poppins', 'DM Sans', 'Archivo', 'Arial'
    )),
  add constraint site_settings_body_font_check
    check (body_font in (
      'Oswald', 'Manrope', 'Inter', 'Montserrat', 'Playfair Display',
      'Lora', 'Roboto', 'Poppins', 'DM Sans', 'Archivo', 'Arial'
    ));
