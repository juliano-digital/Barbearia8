import { Fragment, useEffect, useState, type ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Scissors } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link } from "react-router-dom";
import { PageMeta } from "../components/PageMeta";
import { Marquee } from "../components/ui/marquee";
import { isSupabaseConfigured } from "../lib/supabase";
import { getPublicPage, listPublicSections } from "../services/contentService";
import type { Json, PageSectionRecord } from "../types/database";

gsap.registerPlugin(ScrollTrigger);

type SectionContent = Record<string, string>;

function toSectionContent(value: Json): SectionContent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}

function splitSectionLines(value: string) {
  return value.replace(/\\n/g, "\n").split("\n");
}

function accentAfterFirstSentence(value: string): ReactNode {
  const dashIndex = value.indexOf(" — ");
  if (dashIndex >= 0) {
    return <>{value.slice(0, dashIndex)} — <em>{value.slice(dashIndex + 3)}</em></>;
  }

  const match = /^([\s\S]*?[.!?])\s+([\s\S]+)$/.exec(value.trim());
  if (!match) return value;
  return <>{match[1]}<br /><em>{match[2]}</em></>;
}

function safeHref(value: string | undefined, fallback: string) {
  if (!value) return fallback;
  if (value === "#agendamento") return "/agendamento";
  if (value === "#servicos") return "/servicos";
  return value.startsWith("/") && !value.startsWith("//")
    ? value
    : /^https:\/\//i.test(value)
      ? value
      : fallback;
}

function HomePage() {
  const [sections, setSections] = useState<Record<string, SectionContent>>({});
  const [homePage, setHomePage] = useState<{ title: string; seo_description: string } | null>(null);
  const [contentError, setContentError] = useState("");
  const hero = sections.hero ?? {};
  const about = sections.about ?? {};
  const aboutTitle = about.title === "Mais que passar a máquina. É entender quem senta."
    ? "Precisão técnica com atendimento de alto nível — do jeito que seu tempo merece."
    : about.title ?? "Precisão técnica com atendimento de alto nível — do jeito que seu tempo merece.";
  const heroLines = splitSectionLines(hero.title ?? "SEU ESTILO.\nDO SEU JEITO.");
  const bookingHref = safeHref(hero.cta_href, "/agendamento");
  const isExternalBookingHref = /^https:\/\//i.test(bookingHref);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    async function loadContent() {
      try {
        const page = await getPublicPage("inicio");
        const sectionRows: PageSectionRecord[] = page
          ? await listPublicSections(page.id)
          : [];
        if (!active) return;
        setHomePage(page);
        setSections(
          Object.fromEntries(
            sectionRows.map((section) => [
              section.section_key,
              toSectionContent(section.content),
            ]),
          ),
        );
      } catch (reason) {
        if (!active) return;
        const message = reason instanceof Error ? reason.message : "Falha ao carregar o conteúdo.";
        setContentError(message);
        console.error("Falha ao carregar conteúdo da página inicial:", message);
      }
    }

    void loadContent();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add(
      {
        mobile: "(max-width: 639px)",
        reduceMotion: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const { mobile, reduceMotion } = context.conditions as {
          mobile: boolean;
          reduceMotion: boolean;
        };
        if (reduceMotion) return;

        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => {
          gsap.fromTo(
            element,
            { autoAlpha: 0, y: mobile ? 10 : 24 },
            {
              autoAlpha: 1,
              y: 0,
              duration: mobile ? 0.45 : 0.72,
              ease: "power2.out",
              scrollTrigger: { trigger: element, start: "top 88%", once: true },
            },
          );
        });
      },
    );
    return () => media.revert();
  }, []);

  return (
    <>
      <PageMeta
        title={homePage?.title ?? "Barbearia autoral"}
        description={homePage?.seo_description ?? "Conheça a Fio Bruto Barbearia: cuidado, técnica e estilo com identidade própria."}
      />
      <main className="home-page">
        <section className="hero-section">
          <div
            className="hero-photo"
            aria-hidden="true"
            style={hero.image_url ? { backgroundImage: `url("${hero.image_url}")` } : undefined}
          />
          <div className="hero-scrim" aria-hidden="true" />
          <div className="shell hero-content">
            <div className="hero-copy" data-reveal>
              <p className="eyebrow"><span /> {hero.eyebrow ?? "FIO BRUTO BARBEARIA"}</p>
              <h1>
                {heroLines.map((line, index) => (
                  <Fragment key={`${line}-${index}`}>
                    {index === 1 ? <span>{line}</span> : line}
                    {index < heroLines.length - 1 && <br />}
                  </Fragment>
                ))}
              </h1>
              <p className="hero-description">
                {hero.body ?? "Mais que um corte: um momento para renovar o visual com técnica, personalidade e atenção a cada detalhe."}
              </p>
              <div className="hero-actions">
                <a
                  className="button"
                  href={bookingHref}
                  target={isExternalBookingHref ? "_blank" : undefined}
                  rel={isExternalBookingHref ? "noreferrer" : undefined}
                  data-analytics="home-booking"
                >
                  {hero.cta_label ?? "Agende seu horário"} <ArrowRight size={17} />
                </a>
                <Link className="text-link" to="/servicos">
                  Conheça os serviços <ArrowDown size={15} />
                </Link>
              </div>
              <div className="hero-note">
                <span className="status-dot" />
                <span>SEU PRÓXIMO VISUAL COMEÇA AQUI</span>
              </div>
            </div>
            <div className="hero-stamp" aria-label="Estilo com identidade">
              <span>ESTILO</span>
              <span>PRÓPRIO</span>
              <Scissors size={19} />
            </div>
            <a href="#apresentacao" className="scroll-cue">
              <span>CONHEÇA A FIO BRUTO</span>
              <ArrowDown size={15} />
            </a>
          </div>
        </section>

        <section className="ticker" aria-label="A identidade da barbearia">
          <Marquee className="ticker-track home-ticker">
            {[
              "TÉCNICA",
              "PERSONALIDADE",
              "ATENÇÃO A CADA DETALHE",
              "OFERTAS DA CASA",
              "PROMOÇÕES ESPECIAIS",
              "AGENDE E CONFIRA",
            ].map((item) => (
              <span className="ticker-item" key={item}>
                {item}<span className="ticker-star" aria-hidden="true">✳</span>
              </span>
            ))}
          </Marquee>
        </section>

        <section id="apresentacao" className="section home-intro-section">
          <div className="shell home-intro-grid">
            <div className="home-intro-image" data-reveal>
              <img
                src={about.image_url ?? "https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=1200&q=85"}
                alt="Interior e ferramentas de uma barbearia"
                loading="lazy"
              />
              <span>FIO BRUTO / ESTILO COM IDENTIDADE</span>
            </div>
            <div className="home-intro-copy" data-reveal>
              <p className="eyebrow"><span /> {about.eyebrow ?? "BEM-VINDO À FIO BRUTO"}</p>
              <h2>{accentAfterFirstSentence(aboutTitle)}</h2>
              <p>{about.body ?? "A Fio Bruto é uma barbearia para quem valoriza autenticidade. Um ambiente acolhedor, atendimento próximo e uma experiência que começa na chegada."}</p>
              <Link className="text-link" to="/servicos">
                EXPLORE A BARBEARIA <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
          {contentError && <p className="shell content-error" role="alert">{contentError}</p>}
        </section>
      </main>
    </>
  );
}

export default HomePage;
