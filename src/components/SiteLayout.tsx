import { useEffect, useState, type MouseEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  House,
  MapPin,
  MessageCircle,
  Menu,
  Phone,
  ShoppingBag,
  Scissors,
  Sun,
  Moon,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useSiteSettings } from "../context/SiteSettingsContext";
import {
  readAnalyticsConsent,
  clearAnalyticsConsent,
  saveAnalyticsConsent,
  trackEvent,
} from "../lib/analytics";
import { PwaInstallPrompt } from "./PwaInstallPrompt";

type SiteTheme = "day" | "night";

export function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [siteTheme, setSiteTheme] = useState<SiteTheme>(() =>
    document.documentElement.dataset.siteTheme === "day" ? "day" : "night",
  );
  const [consent, setConsent] = useState<"accepted" | "rejected" | null>(
    readAnalyticsConsent,
  );
  const location = useLocation();
  const { settings } = useSiteSettings();
  const instagramUrl = safeHttpsUrl(settings.instagram_url);
  const address = "Rua Farroupilha, 4545 - Centro, Canoas - RS, 92032-090";
  const phone = "3030303030";
  const phoneDigits = phone.replace(/\D/g, "");
  const whatsapp = (
    settings.whatsapp_number ??
    import.meta.env.VITE_WHATSAPP_NUMBER ??
    ""
  ).replace(/\D/g, "");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  useEffect(() => {
    setMenuOpen(false);
    void trackEvent("page_view", location.pathname);
  }, [location.pathname, consent]);

  useEffect(() => {
    function syncSiteTheme() {
      setSiteTheme(
        document.documentElement.dataset.siteTheme === "day" ? "day" : "night",
      );
    }

    window.addEventListener("site-theme-change", syncSiteTheme);
    return () => window.removeEventListener("site-theme-change", syncSiteTheme);
  }, []);

  function handleClick(event: MouseEvent<HTMLElement>) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const tracked = target.closest<HTMLElement>("[data-analytics]");
    if (!tracked) return;
    void trackEvent(
      "cta_click",
      location.pathname,
      tracked.dataset.analytics ?? null,
    );
  }

  function updateConsent(value: "accepted" | "rejected") {
    saveAnalyticsConsent(value);
    setConsent(value);
  }

  function toggleSiteTheme() {
    const nextTheme = siteTheme === "day" ? "night" : "day";
    sessionStorage.setItem("fio-bruto-manual-theme", nextTheme);
    document.documentElement.dataset.siteTheme = nextTheme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", nextTheme === "day" ? "#f5f3eb" : "#080a09");
    setSiteTheme(nextTheme);
  }

  return (
    <div className="public-shell" onClick={handleClick}>
      <header className="site-header">
        <div className="shell flex h-[76px] items-center justify-between">
          <BrandLink />
          <nav
            aria-label="Navegação principal"
            className={menuOpen ? "mobile-nav mobile-nav-open" : "mobile-nav"}
          >
            <NavLink to="/" end>Início</NavLink>
            <NavLink to="/servicos">Serviços</NavLink>
            <NavLink to="/loja">Loja</NavLink>
            <NavLink to="/faq">Dúvidas</NavLink>
            <NavLink to="/meushorarios">Meus horários</NavLink>
            <ThemeToggle
              theme={siteTheme}
              onToggle={toggleSiteTheme}
              className="header-theme-toggle"
            />
            <NavLink to="/agendamento" className="button button-small nav-booking" data-analytics="booking">
              Agendamento <ArrowUpRight size={15} />
            </NavLink>
          </nav>
          <button
            type="button"
            className="menu-toggle"
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <Outlet />

      <footer className="site-footer">
        <div className="shell footer-main">
          <section className="footer-block footer-brand-block">
            <BrandLink />
            <p>Tradição, estilo e precisão em cada corte.</p>
            <Link className="button button-small footer-booking" to="/agendamento" data-analytics="footer-booking">
              Agendar horário <ArrowRight size={15} />
            </Link>
          </section>

          <section className="footer-block">
            <h2>Visite a barbearia</h2>
            <a className="footer-detail-link" href={mapsUrl} target="_blank" rel="noreferrer">
              <MapPin size={17} />
              <span>{address}</span>
            </a>
            <a className="footer-text-link" href={mapsUrl} target="_blank" rel="noreferrer">
              Como chegar <ArrowUpRight size={14} />
            </a>
          </section>

          <section className="footer-block">
            <h2>Horários</h2>
            <p className="footer-detail"><Clock3 size={17} /><span>Seg a sex: 09h às 18h</span></p>
            <p className="footer-hours-note">Sáb e dom: fechado</p>
          </section>

          <section className="footer-block">
            <h2>Contato</h2>
            {whatsapp.length >= 10 && whatsapp.length <= 15 && (
              <a className="footer-detail-link" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" data-analytics="footer-whatsapp">
                <MessageCircle size={17} />
                <span>WhatsApp</span>
              </a>
            )}
            {phoneDigits && (
              <a className="footer-detail-link" href={`tel:${phoneDigits}`}>
                <Phone size={17} />
                <span>{phone}</span>
              </a>
            )}
            {instagramUrl && (
              <a className="footer-detail-link" href={instagramUrl} target="_blank" rel="noreferrer" data-analytics="instagram">
                <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r=".75" fill="currentColor" />
                </svg>
                <span>Instagram</span>
                <ArrowUpRight size={13} />
              </a>
            )}
          </section>

          <section className="footer-block">
            <h2>Navegação</h2>
            <nav className="footer-nav" aria-label="Links úteis">
              <Link to="/">Início</Link>
              <Link to="/servicos">Serviços</Link>
              <Link to="/loja">Loja</Link>
              <Link to="/faq">Dúvidas</Link>
              <Link to="/meushorarios">Meus horários</Link>
            </nav>
          </section>
        </div>
        <div className="shell footer-bottom">
          <span>© {new Date().getFullYear()} {settings.business_name.toUpperCase()}. Todos os direitos reservados.</span>
          <span>CNPJ: 999999999999</span>
          <div className="footer-legal-links">
            <Link to="/pagina/politica-de-privacidade">Política de Privacidade</Link>
            <Link to="/pagina/termos-de-uso">Termos de Uso</Link>
            <button type="button" className="privacy-settings-link" onClick={() => { clearAnalyticsConsent(); setConsent(null); }}>
              Preferências de privacidade
            </button>
          </div>
          <span className="footer-credit">
            Desenvolvido por <a href="https://juliano.appmodelo.com" target="_blank" rel="noreferrer">Juliano / DevLocal</a>
            <a href="https://wa.me/5551993667248" target="_blank" rel="noreferrer" aria-label="Fale com o desenvolvedor pelo WhatsApp">(51) 99366-7248</a>
          </span>
          <PwaInstallPrompt app="client" />
        </div>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="Navegação principal mobile">
        <NavLink to="/" end>
          <House size={20} aria-hidden="true" />
          <span>Início</span>
        </NavLink>
        <NavLink to="/servicos">
          <Scissors size={20} aria-hidden="true" />
          <span>Serviços</span>
        </NavLink>
        <NavLink className="mobile-bottom-nav-booking" to="/agendamento" data-analytics="mobile-booking">
          <span className="bottom-nav-cta-icon"><CalendarDays size={20} aria-hidden="true" /></span>
          <span>Agendar</span>
        </NavLink>
        <NavLink to="/loja">
          <ShoppingBag size={20} aria-hidden="true" />
          <span>Loja</span>
        </NavLink>
        <NavLink to="/meushorarios" aria-label="Meus horários">
          <Clock3 size={20} aria-hidden="true" />
          <span>Horários</span>
        </NavLink>
        <ThemeToggle
          theme={siteTheme}
          onToggle={toggleSiteTheme}
          className="mobile-bottom-nav-theme"
        />
      </nav>

      {consent === null && (
        <aside className="analytics-consent" aria-label="Preferências de privacidade">
          <p>Usamos métricas anônimas de navegação apenas com sua autorização.</p>
          <div>
            <button type="button" onClick={() => updateConsent("rejected")}>Recusar</button>
            <button type="button" className="button button-small" onClick={() => updateConsent("accepted")}>
              Aceitar
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}

function safeHttpsUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function ThemeToggle({
  theme,
  onToggle,
  className,
}: {
  theme: SiteTheme;
  onToggle: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      className={className}
      aria-label={theme === "day"
        ? "Tema claro ativo. Ativar tema escuro"
        : "Tema escuro ativo. Ativar tema claro"}
      aria-pressed={theme === "day"}
      onClick={onToggle}
    >
      {theme === "day"
        ? <Moon size={20} aria-hidden="true" />
        : <Sun size={20} aria-hidden="true" />}
      <span className="theme-toggle-label">Tema</span>
    </button>
  );
}

function BrandLink() {
  const { settings } = useSiteSettings();

  return (
    <Link to="/" className="brand-mark" aria-label={`${settings.business_name} — início`}>
      {settings.logo_url ? (
        <img className="site-logo" src={settings.logo_url} alt="" />
      ) : (
        <span className="brand-icon"><Scissors size={19} strokeWidth={2.2} /></span>
      )}
      <span>
        {settings.business_name.toUpperCase()}
        <small>BARBEARIA AUTORAL</small>
      </span>
    </Link>
  );
}
