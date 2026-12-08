import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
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
import { formatBusinessHours, formatClosedDays, safeSiteHref } from "../lib/siteContent";
import type { SiteLink } from "../types/database";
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
  const globalContent = settings.global_content;
  const mobileNavigation = globalContent.mobile_navigation;
  const instagramUrl = safeHttpsUrl(settings.instagram_url);
  const address = settings.address?.trim() ?? "";
  const phone = settings.contact_phone?.trim() ?? "";
  const phoneDigits = phone.replace(/\D/g, "");
  const whatsapp = (
    settings.whatsapp_number ??
    import.meta.env.VITE_WHATSAPP_NUMBER ??
    ""
  ).replace(/\D/g, "");
  const creditWhatsapp = globalContent.footer_credit_whatsapp.replace(/\D/g, "");
  const mapsUrl = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : "";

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
            {globalContent.header_navigation.map((item, index) => (
              <SiteLinkItem key={`${item.href}-${index}`} item={item} className={item.href === "/agendamento" ? "button button-small nav-booking" : undefined} />
            ))}
            <ThemeToggle
              theme={siteTheme}
              onToggle={toggleSiteTheme}
              className="header-theme-toggle"
            />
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
            <p>{globalContent.footer_tagline}</p>
            <SiteLinkItem item={{ label: globalContent.footer_booking_label, href: globalContent.footer_booking_href }} className="button button-small footer-booking" analytics="footer-booking">
              <ArrowRight size={15} />
            </SiteLinkItem>
          </section>

          <section className="footer-block">
            <h2>{globalContent.footer_visit_title}</h2>
            {address && mapsUrl && (
              <>
                <a className="footer-detail-link" href={mapsUrl} target="_blank" rel="noreferrer">
                  <MapPin size={17} />
                  <span>{address}</span>
                </a>
                <a className="footer-text-link" href={mapsUrl} target="_blank" rel="noreferrer">
                  {globalContent.footer_map_label} <ArrowUpRight size={14} />
                </a>
              </>
            )}
          </section>

          <section className="footer-block">
            <h2>{globalContent.footer_hours_title}</h2>
            <p className="footer-detail"><Clock3 size={17} /><span>{formatBusinessHours(globalContent)}</span></p>
            {formatClosedDays(globalContent) && <p className="footer-hours-note">{formatClosedDays(globalContent)}</p>}
          </section>

          <section className="footer-block">
            <h2>{globalContent.footer_contact_title}</h2>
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
            {settings.contact_email && (
              <a className="footer-detail-link" href={`mailto:${settings.contact_email}`}>
                <span>{settings.contact_email}</span>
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
            <h2>{globalContent.footer_navigation_title}</h2>
            <nav className="footer-nav" aria-label="Links úteis">
              {globalContent.footer_navigation.map((item, index) => (
                <SiteLinkItem key={`${item.href}-${index}`} item={item} />
              ))}
            </nav>
          </section>
        </div>
        <div className="shell footer-bottom">
          <span>© {new Date().getFullYear()} {settings.business_name.toUpperCase()}. Todos os direitos reservados.</span>
          {globalContent.business_registration && <span>{globalContent.business_registration}</span>}
          <div className="footer-legal-links">
            {globalContent.legal_navigation.map((item, index) => (
              <SiteLinkItem key={`${item.href}-${index}`} item={item} />
            ))}
            <button type="button" className="privacy-settings-link" onClick={() => { clearAnalyticsConsent(); setConsent(null); }}>
              Preferências de privacidade
            </button>
          </div>
          <span className="footer-credit">
            {globalContent.footer_credit_label}{" "}
            {globalContent.footer_credit_url && (
              <a href={safeSiteHref(globalContent.footer_credit_url)} target="_blank" rel="noreferrer">{globalContent.footer_credit_name}</a>
            )}
            {creditWhatsapp.length >= 10 && creditWhatsapp.length <= 15 && (
              <a href={`https://wa.me/${creditWhatsapp}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${globalContent.footer_credit_phone_label}`}>
                {globalContent.footer_credit_phone_label}
              </a>
            )}
          </span>
          <PwaInstallPrompt app="client" />
        </div>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="Navegação principal mobile">
        {mobileNavigation.map((item, index) => (
          <MobileSiteLink key={`${item.href}-${index}`} item={item} />
        ))}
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

function SiteLinkItem({
  item,
  className,
  analytics,
  children,
}: {
  item: SiteLink;
  className?: string;
  analytics?: string;
  children?: ReactNode;
}) {
  const href = safeSiteHref(item.href);
  const content = <>{children}<span>{item.label}</span></>;
  if (href.startsWith("https://")) {
    return <a className={className} href={href} target="_blank" rel="noreferrer" data-analytics={analytics}>{content}</a>;
  }
  return (
    <NavLink
      to={href}
      end={href === "/"}
      className={({ isActive }) => [className, isActive && !className?.includes("button") ? "active" : ""].filter(Boolean).join(" ")}
      data-analytics={analytics}
    >
      {content}
    </NavLink>
  );
}

function MobileSiteLink({ item }: { item: SiteLink }) {
  const href = safeSiteHref(item.href);
  const icon = href === "/" ? <House size={20} aria-hidden="true" />
    : href === "/servicos" ? <Scissors size={20} aria-hidden="true" />
      : href === "/loja" ? <ShoppingBag size={20} aria-hidden="true" />
        : href === "/agendamento" ? <CalendarDays size={20} aria-hidden="true" />
          : href === "/meushorarios" ? <Clock3 size={20} aria-hidden="true" />
            : <ArrowUpRight size={20} aria-hidden="true" />;
  const className = href === "/agendamento" ? "mobile-bottom-nav-booking" : undefined;
  return (
    <SiteLinkItem item={item} className={className} analytics={href === "/agendamento" ? "mobile-booking" : undefined}>
      {className ? <span className="bottom-nav-cta-icon">{icon}</span> : icon}
    </SiteLinkItem>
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
        <small>{settings.global_content.brand_tagline}</small>
      </span>
    </Link>
  );
}
