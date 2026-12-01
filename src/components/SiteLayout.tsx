import { useEffect, useState, type MouseEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  Scissors,
  X,
} from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useSiteSettings } from "../context/SiteSettingsContext";
import {
  readAnalyticsConsent,
  clearAnalyticsConsent,
  saveAnalyticsConsent,
  trackEvent,
} from "../lib/analytics";

export function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [consent, setConsent] = useState<"accepted" | "rejected" | null>(
    readAnalyticsConsent,
  );
  const location = useLocation();
  const { settings } = useSiteSettings();
  const instagramUrl = safeHttpsUrl(settings.instagram_url);

  useEffect(() => {
    setMenuOpen(false);
    void trackEvent("page_view", location.pathname);
  }, [location.pathname, consent]);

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

  return (
    <div className="public-shell" onClick={handleClick}>
      <header className="site-header">
        <div className="shell flex h-[76px] items-center justify-between">
          <BrandLink />
          <nav
            aria-label="Navegação principal"
            className={menuOpen ? "mobile-nav mobile-nav-open" : "mobile-nav"}
          >
            <Link to="/servicos">Serviços</Link>
            <Link to="/sobre">A casa</Link>
            <Link to="/faq">Dúvidas</Link>
            <Link to="/agendamento" className="button button-small nav-booking" data-analytics="booking">
              Agendar horário <ArrowUpRight size={15} />
            </Link>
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
          <BrandLink />
          <p>Seu estilo. Sua cadeira. Seu momento.</p>
          <Link className="back-top" to="/">
            INÍCIO <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="shell footer-bottom">
          <span>© {new Date().getFullYear()} FIO BRUTO BARBEARIA</span>
          {instagramUrl && <a className="footer-social" href={instagramUrl} target="_blank" rel="noreferrer" data-analytics="instagram">INSTAGRAM</a>}
          <button type="button" className="privacy-settings-link" onClick={() => { clearAnalyticsConsent(); setConsent(null); }}>
            PRIVACIDADE
          </button>
          <Link to="/admin/login">ÁREA ADMINISTRATIVA</Link>
        </div>
      </footer>

      <Link className="mobile-booking" to="/agendamento#contato-form" data-analytics="mobile-booking">
        Agendar horário <ArrowRight size={16} />
      </Link>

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
