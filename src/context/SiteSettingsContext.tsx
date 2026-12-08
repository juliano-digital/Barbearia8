import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import type { SiteSettings } from "../types/database";

const defaults: SiteSettings = {
  id: "global",
  business_name: "BARBEARIA",
  logo_url: null,
  primary_color: "#00e6a0",
  secondary_color: "#b8f52a",
  background_color: "#080a09",
  text_color: "#f2f4f1",
  heading_font: "Oswald",
  body_font: "Manrope",
  title_scale: 100,
  description_scale: 100,
  contact_email: null,
  contact_phone: null,
  whatsapp_number: null,
  address: null,
  instagram_url: null,
  global_content: {
    brand_tagline: "BARBEARIA AUTORAL",
    header_navigation: [
      { label: "Início", href: "/" },
      { label: "Serviços", href: "/servicos" },
      { label: "Loja", href: "/loja" },
      { label: "Dúvidas", href: "/faq" },
      { label: "Meus horários", href: "/meushorarios" },
      { label: "Agendamento", href: "/agendamento" },
    ],
    mobile_navigation: [
      { label: "Início", href: "/" },
      { label: "Serviços", href: "/servicos" },
      { label: "Agendar", href: "/agendamento" },
      { label: "Loja", href: "/loja" },
      { label: "Horários", href: "/meushorarios" },
    ],
    footer_tagline: "Tradição, estilo e precisão em cada corte.",
    footer_visit_title: "Visite a barbearia",
    footer_map_label: "Como chegar",
    footer_hours_title: "Horários",
    booking_opening_time: "09:00",
    booking_closing_time: "18:00",
    booking_working_days: [1, 2, 3, 4, 5],
    footer_contact_title: "Contato",
    footer_navigation_title: "Navegação",
    footer_navigation: [
      { label: "Início", href: "/" },
      { label: "Serviços", href: "/servicos" },
      { label: "Loja", href: "/loja" },
      { label: "Dúvidas", href: "/faq" },
      { label: "Meus horários", href: "/meushorarios" },
    ],
    legal_navigation: [
      { label: "Política de Privacidade", href: "/pagina/politica-de-privacidade" },
      { label: "Termos de Uso", href: "/pagina/termos-de-uso" },
    ],
    footer_booking_label: "Agendar horário",
    footer_booking_href: "/agendamento",
    business_registration: "",
    footer_credit_label: "Desenvolvido por",
    footer_credit_name: "Juliano / DevLocal",
    footer_credit_url: "https://juliano.appmodelo.com",
    footer_credit_whatsapp: "5551993667248",
    footer_credit_phone_label: "(51) 99366-7248",
  },
  updated_at: "",
};

type SiteSettingsContextValue = {
  settings: SiteSettings;
  loading: boolean;
  error: string | null;
  configured: boolean;
  refresh: () => Promise<void>;
};

const SiteSettingsContext = createContext<SiteSettingsContextValue | null>(null);

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(defaults);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data, error: queryError } = await supabase
        .from("site_settings")
        .select("*")
        .eq("id", "global")
        .maybeSingle();
      if (queryError) throw queryError;
      if (data) setSettings(data);
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "Não foi possível carregar as configurações.";
      setError(message);
      throw reason;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh().catch((reason: unknown) => {
      console.error("Falha ao carregar as configurações do site:", reason);
    });
  }, [refresh]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--color-neon", settings.primary_color);
    root.style.setProperty("--color-acid", settings.secondary_color);
    root.style.setProperty("--color-ink", settings.background_color);
    root.style.setProperty("--color-paper", settings.text_color);
    root.style.setProperty(
      "--font-display",
      `"${settings.heading_font}", Impact, sans-serif`,
    );
    root.style.setProperty(
      "--font-body",
      `"${settings.body_font}", Arial, sans-serif`,
    );
    root.style.setProperty("--title-scale", String(settings.title_scale / 100));
    root.style.setProperty(
      "--description-scale",
      String(settings.description_scale / 100),
    );
  }, [settings]);

  const value = useMemo(
    () => ({ settings, loading, error, configured: isSupabaseConfigured, refresh }),
    [settings, loading, error, refresh],
  );

  return (
    <SiteSettingsContext.Provider value={value}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) throw new Error("useSiteSettings requer SiteSettingsProvider.");
  return context;
}

