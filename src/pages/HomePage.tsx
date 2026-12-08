import { Fragment, useEffect, type ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Scissors } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link } from "react-router-dom";
import { PageMeta } from "../components/PageMeta";
import { Marquee } from "../components/ui/marquee";
import { useAsyncData } from "../hooks/useAsyncData";
import { isSupabaseConfigured } from "../lib/supabase";
import {
  getPublicPage,
  listPublicFaqs,
  listPublicSections,
  listPublicServices,
  listPublicTestimonials,
} from "../services/contentService";
import type { Json, PageSectionRecord } from "../types/database";

gsap.registerPlugin(ScrollTrigger);

type SectionContent = { [key: string]: Json | undefined };

function toSectionContent(value: Json): SectionContent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return value;
}

function text(content: SectionContent, key: string, fallback = "") {
  const value = content[key];
  return typeof value === "string" ? value : fallback;
}

function textList(content: SectionContent, key: string, fallback: string[]) {
  const value = content[key];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : fallback;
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

function safeHref(value: string, fallback: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : fallback;
  } catch {
    return fallback;
  }
}

function ContentLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const safe = safeHref(href, "/agendamento");
  return safe.startsWith("https:")
    ? <a className={className} href={safe} target="_blank" rel="noreferrer">{children}</a>
    : <Link className={className} to={safe}>{children}</Link>;
}

const offlineSections = [
  {
    section_key: "hero",
    content: {
      eyebrow: "FIO BRUTO BARBEARIA",
      title: "SEU ESTILO.\nDO SEU JEITO.",
      body: "Mais que um corte: um momento para renovar o visual com técnica, personalidade e atenção a cada detalhe.",
      cta_label: "Agende seu horário",
      cta_href: "/agendamento",
      secondary_cta_label: "Conheça os serviços",
      secondary_cta_href: "/servicos",
      note: "SEU PRÓXIMO VISUAL COMEÇA AQUI",
      stamp_first_line: "ESTILO",
      stamp_second_line: "PRÓPRIO",
      scroll_label: "CONHEÇA A FIO BRUTO",
    },
  },
  {
    section_key: "ticker",
    content: {
      aria_label: "A identidade da barbearia",
      items: ["TÉCNICA", "PERSONALIDADE", "ATENÇÃO A CADA DETALHE", "OFERTAS DA CASA", "PROMOÇÕES ESPECIAIS", "AGENDE E CONFIRA"],
    },
  },
  {
    section_key: "about",
    content: {
      eyebrow: "BEM-VINDO À FIO BRUTO",
      title: "Precisão técnica com atendimento de alto nível — do jeito que seu tempo merece.",
      body: "A Fio Bruto é uma barbearia para quem valoriza autenticidade. Um ambiente acolhedor, atendimento próximo e uma experiência que começa na chegada.",
      image_alt: "Interior e ferramentas de uma barbearia",
      image_caption: "FIO BRUTO / ESTILO COM IDENTIDADE",
      cta_label: "EXPLORE A BARBEARIA",
      cta_href: "/servicos",
    },
  },
  {
    section_key: "services",
    content: {
      eyebrow: "SERVIÇOS",
      title: "O ritual é seu. O cuidado é nosso.",
      body: "Sem corte pronto de catálogo. A gente conversa, entende o que você quer e trabalha cada detalhe até ficar com a sua cara.",
      cta_label: "Ver todos os serviços",
      cta_href: "/servicos",
    },
  },
  { section_key: "testimonials", content: { eyebrow: "QUEM JÁ SENTOU NA CADEIRA", title: "O resultado fala quando é de verdade." } },
  { section_key: "faq", content: { eyebrow: "DÚVIDAS", title: "Na dúvida? Chama no papo.", cta_label: "Ver todas as perguntas", cta_href: "/faq" } },
  {
    section_key: "final-cta",
    content: {
      eyebrow: "SEU PRÓXIMO VISUAL",
      title: "Pronto pra mudar o corte?",
      body: "Conta pra gente o que você quer. O próximo passo acontece no agendamento, sem compromisso.",
      button_label: "Pedir meu horário",
      button_href: "/agendamento",
    },
  },
];

function HomePage() {
  const { data: homePage, error: pageError } = useAsyncData(() => getPublicPage("inicio"), []);
  const { data: sections, error: sectionsError } = useAsyncData(
    () => homePage ? listPublicSections(homePage.id) : Promise.resolve([]),
    [homePage?.id],
  );
  const { data: services, error: servicesError } = useAsyncData(listPublicServices, []);
  const { data: faqs, error: faqsError } = useAsyncData(listPublicFaqs, []);
  const { data: testimonials, error: testimonialsError } = useAsyncData(listPublicTestimonials, []);
  const contentError = [pageError, sectionsError, servicesError, faqsError, testimonialsError]
    .filter(Boolean)
    .join(" ");
  const sectionRows = homePage
    ? (sections ?? [])
    : isSupabaseConfigured
      ? []
      : offlineSections.map((section, index) => ({
          id: `offline-${section.section_key}`,
          page_id: "offline",
          section_key: section.section_key,
          component_type: section.section_key === "hero" ? "hero" as const : "text" as const,
          content: section.content,
          sort_order: index,
          is_visible: true,
          updated_at: "",
        }));

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add(
      { mobile: "(max-width: 639px)", reduceMotion: "(prefers-reduced-motion: reduce)" },
      (context) => {
        const { mobile, reduceMotion } = context.conditions as { mobile: boolean; reduceMotion: boolean };
        if (reduceMotion) return;
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => {
          gsap.fromTo(element, { autoAlpha: 0, y: mobile ? 10 : 24 }, {
            autoAlpha: 1,
            y: 0,
            duration: mobile ? 0.45 : 0.72,
            ease: "power2.out",
            scrollTrigger: { trigger: element, start: "top 88%", once: true },
          });
        });
      },
    );
    return () => media.revert();
  }, [sectionRows.length]);

  return (
    <>
      <PageMeta
        title={homePage?.title ?? "Barbearia autoral"}
        description={homePage?.seo_description ?? "Conheça a Fio Bruto Barbearia: cuidado, técnica e estilo com identidade própria."}
      />
      <main className="home-page">
        {sectionRows.map((section) => (
          <HomeSection
            key={section.id}
            section={section}
            services={services ?? []}
            faqs={faqs ?? []}
            testimonials={testimonials ?? []}
          />
        ))}
        {contentError && <p className="shell content-error" role="alert">Não foi possível carregar o conteúdo editável da página: {contentError}</p>}
      </main>
    </>
  );
}

function HomeSection({
  section,
  services,
  faqs,
  testimonials,
}: {
  section: PageSectionRecord;
  services: Awaited<ReturnType<typeof listPublicServices>>;
  faqs: Awaited<ReturnType<typeof listPublicFaqs>>;
  testimonials: Awaited<ReturnType<typeof listPublicTestimonials>>;
}) {
  const content = toSectionContent(section.content);
  switch (section.section_key) {
    case "hero":
      return <HomeHero content={content} />;
    case "ticker":
      return <HomeTicker content={content} />;
    case "about":
      return <HomeAbout content={content} />;
    case "services":
      return <HomeServices content={content} services={services} />;
    case "testimonials":
      return <HomeTestimonials content={content} testimonials={testimonials} />;
    case "faq":
      return <HomeFaq content={content} faqs={faqs} />;
    case "final-cta":
      return <HomeCallToAction content={content} />;
    default:
      return <GenericHomeSection content={content} />;
  }
}

function HomeHero({ content }: { content: SectionContent }) {
  const title = splitSectionLines(text(content, "title", "SEU ESTILO.\nDO SEU JEITO."));
  const image = text(content, "image_url");
  return (
    <section className="hero-section">
      <div className="hero-photo" aria-hidden="true" style={image ? { backgroundImage: `url("${image}")` } : undefined} />
      <div className="hero-scrim" aria-hidden="true" />
      <div className="shell hero-content">
        <div className="hero-copy" data-reveal>
          <p className="eyebrow"><span /> {text(content, "eyebrow", "FIO BRUTO BARBEARIA")}</p>
          <h1>{title.map((line, index) => <Fragment key={`${line}-${index}`}>{index === 1 ? <span>{line}</span> : line}{index < title.length - 1 && <br />}</Fragment>)}</h1>
          <p className="hero-description">{text(content, "body", "Mais que um corte: um momento para renovar o visual com técnica, personalidade e atenção a cada detalhe.")}</p>
          <div className="hero-actions">
            <ContentLink className="button" href={text(content, "cta_href", "/agendamento")}>{text(content, "cta_label", "Agende seu horário")} <ArrowRight size={17} /></ContentLink>
            <ContentLink className="text-link" href={text(content, "secondary_cta_href", "/servicos")}>{text(content, "secondary_cta_label", "Conheça os serviços")} <ArrowDown size={15} /></ContentLink>
          </div>
          {text(content, "note") && <div className="hero-note"><span className="status-dot" /><span>{text(content, "note")}</span></div>}
        </div>
        {(text(content, "stamp_first_line") || text(content, "stamp_second_line")) && (
          <div className="hero-stamp" aria-label={`${text(content, "stamp_first_line")} ${text(content, "stamp_second_line")}`}>
            <span>{text(content, "stamp_first_line")}</span>
            <span>{text(content, "stamp_second_line")}</span>
            <Scissors size={19} />
          </div>
        )}
        {text(content, "scroll_label") && <a href="#apresentacao" className="scroll-cue"><span>{text(content, "scroll_label")}</span><ArrowDown size={15} /></a>}
      </div>
    </section>
  );
}

function HomeTicker({ content }: { content: SectionContent }) {
  const items = textList(content, "items", []);
  if (!items.length) return null;
  return (
    <section className="ticker" aria-label={text(content, "aria_label", "A identidade da barbearia")}>
      <Marquee className="ticker-track home-ticker">
        {items.map((item, index) => <span className="ticker-item" key={`${item}-${index}`}>{item}<span className="ticker-star" aria-hidden="true">✳</span></span>)}
      </Marquee>
    </section>
  );
}

function HomeAbout({ content }: { content: SectionContent }) {
  const image = text(content, "image_url");
  return (
    <section id="apresentacao" className="section home-intro-section">
      <div className="shell home-intro-grid">
        <div className="home-intro-image" data-reveal>
          {image && <img src={image} alt={text(content, "image_alt", "")} loading="lazy" />}
          {text(content, "image_caption") && <span>{text(content, "image_caption")}</span>}
        </div>
        <div className="home-intro-copy" data-reveal>
          <p className="eyebrow"><span /> {text(content, "eyebrow", "BEM-VINDO À FIO BRUTO")}</p>
          <h2>{accentAfterFirstSentence(text(content, "title", "Precisão técnica com atendimento de alto nível — do jeito que seu tempo merece."))}</h2>
          <p>{text(content, "body", "A Fio Bruto é uma barbearia para quem valoriza autenticidade. Um ambiente acolhedor, atendimento próximo e uma experiência que começa na chegada.")}</p>
          <ContentLink className="text-link" href={text(content, "cta_href", "/servicos")}>{text(content, "cta_label", "EXPLORE A BARBEARIA")} <ArrowUpRight size={15} /></ContentLink>
        </div>
      </div>
    </section>
  );
}

function HomeServices({ content, services }: { content: SectionContent; services: Awaited<ReturnType<typeof listPublicServices>> }) {
  const detailsLabel = text(content, "detail_label", "DETALHES DO SERVIÇO");
  return (
    <section className="section home-services-section">
      <div className="shell">
        <SectionHeading content={content} />
        <div className="inner-service-grid">
          {services.slice(0, 3).map((service) => (
            <article className="inner-service-card" key={service.id}>
              {service.image_url && <img src={service.image_url} alt={`${service.name} na barbearia`} loading="lazy" />}
              <div className="inner-service-card-copy">
                <h3>{service.name}</h3>
                <p>{service.short_description}</p>
                <Link to={`/servicos/${service.slug}`} className="text-link">{detailsLabel} <ArrowRight size={15} /></Link>
              </div>
            </article>
          ))}
          {!services.length && <p className="empty-state">{text(content, "empty_label", "Nenhum serviço publicado no momento.")}</p>}
        </div>
        <ContentLink className="button button-small home-section-link" href={text(content, "cta_href", "/servicos")}>{text(content, "cta_label", "Ver todos os serviços")} <ArrowRight size={15} /></ContentLink>
      </div>
    </section>
  );
}

function HomeTestimonials({ content, testimonials }: { content: SectionContent; testimonials: Awaited<ReturnType<typeof listPublicTestimonials>> }) {
  return (
    <section className="section home-testimonials-section">
      <div className="shell">
        <SectionHeading content={content} />
        {testimonials.length > 0 && (
          <div className="testimonial-grid">
            {testimonials.map((item) => (
              <article className="testimonial-card" key={item.id}>
                <p>{item.quote}</p>
                <footer><span>{item.client_name}</span><span aria-label={`${item.rating} estrelas`}>{"★".repeat(item.rating)}</span></footer>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function HomeFaq({ content, faqs }: { content: SectionContent; faqs: Awaited<ReturnType<typeof listPublicFaqs>> }) {
  return (
    <section className="section home-faq-section">
      <div className="shell">
        <SectionHeading content={content} />
        <div className="faq-list inner-faq-list">
          {faqs.slice(0, 4).map((faq, index) => (
            <details className="faq-item" key={faq.id} open={index === 0}>
              <summary><span>{faq.question}</span><span className="faq-plus" aria-hidden="true" /></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
        <ContentLink className="text-link home-section-link" href={text(content, "cta_href", "/faq")}>{text(content, "cta_label", "Ver todas as perguntas")} <ArrowRight size={15} /></ContentLink>
      </div>
    </section>
  );
}

function HomeCallToAction({ content }: { content: SectionContent }) {
  return (
    <section className="section home-final-cta">
      <div className="shell">
        <SectionHeading content={content} />
        <p>{text(content, "body")}</p>
        <ContentLink className="button" href={text(content, "button_href", "/agendamento")}>{text(content, "button_label", "Pedir meu horário")} <ArrowRight size={17} /></ContentLink>
      </div>
    </section>
  );
}

function SectionHeading({ content }: { content: SectionContent }) {
  return (
    <div className="home-section-heading">
      {text(content, "eyebrow") && <p className="eyebrow"><span /> {text(content, "eyebrow")}</p>}
      {text(content, "title") && <h2>{text(content, "title")}</h2>}
      {text(content, "body") && <p>{text(content, "body")}</p>}
    </div>
  );
}

function GenericHomeSection({ content }: { content: SectionContent }) {
  return (
    <section className="section">
      <div className="shell cms-sections">
        {text(content, "eyebrow") && <p className="eyebrow"><span /> {text(content, "eyebrow")}</p>}
        {text(content, "title") && <h2>{text(content, "title")}</h2>}
        {text(content, "body") && <p>{text(content, "body")}</p>}
        {text(content, "image_url") && <img src={text(content, "image_url")} alt={text(content, "image_alt")} loading="lazy" />}
      </div>
    </section>
  );
}

export default HomePage;
