import { Fragment, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  MapPin,
  Scissors,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link } from "react-router-dom";
import { Marquee } from "../components/ui/marquee";
import { PageMeta } from "../components/PageMeta";
import { isSupabaseConfigured } from "../lib/supabase";
import {
  getPublicPage,
  listPublicFaqs,
  listPublicSections,
  listPublicServices,
  listPublicTestimonials,
} from "../services/contentService";
import type {
  FaqRecord,
  Json,
  PageSectionRecord,
  ServiceRecord,
  TestimonialRecord,
} from "../types/database";

gsap.registerPlugin(ScrollTrigger);

const services = [
  {
    number: "01",
    slug: "cabelo",
    name: "Cabelo",
    description: "Corte desenhado para o seu formato, sua textura e seu jeito.",
    image:
      "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=960&q=85",
    alt: "Barbeiro trabalhando no acabamento de um corte",
    tag: "CORTE NA RÉGUA",
  },
  {
    number: "02",
    slug: "barba",
    name: "Barba",
    description: "Desenho, volume e acabamento pensados para o seu rosto.",
    image:
      "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=960&q=85",
    alt: "Cadeira e estação de trabalho em uma barbearia",
    tag: "RITUAL DE BARBA",
  },
  {
    number: "03",
    slug: "combo-completo",
    name: "Combo completo",
    description: "Cabelo e barba no mesmo ritual. Você sai pronto por inteiro.",
    image:
      "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=960&q=85",
    alt: "Barbeiro preparando um cliente para o corte",
    tag: "DO SEU JEITO",
  },
];

const faqs = [
  {
    question: "Como faço para marcar um horário?",
    answer:
      "Na página de agendamento, escolha o serviço, a data e um horário disponível. A reserva fica pendente até a confirmação da barbearia.",
  },
  {
    question: "Posso levar uma foto de referência?",
    answer:
      "Claro. Uma referência ajuda a conversa, mas o corte é adaptado ao seu cabelo, ao formato do rosto e ao resultado que você procura.",
  },
  {
    question: "Posso agendar cabelo e barba juntos?",
    answer:
      "Sim. Escolha “Combo completo” na página de agendamento e reserve um horário de 60 minutos.",
  },
  {
    question: "Onde fica a barbearia?",
    answer:
      "O endereço ainda precisa ser informado pelo estabelecimento. Confirme a localização ao combinar seu horário pelo WhatsApp.",
  },
];

type SectionContent = Record<string, string>;

function toSectionContent(value: Json): SectionContent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

function safeHref(value: string | undefined, fallback: string) {
  if (!value) return fallback;
  return value.startsWith("/") && !value.startsWith("//")
    ? value
    : value.startsWith("#") || /^https:\/\//i.test(value)
      ? value
      : fallback;
}

function splitSectionLines(value: string) {
  return value.replace(/\\n/g, "\n").split("\n");
}

function HomePage() {
  const [publicServices, setPublicServices] = useState<ServiceRecord[]>([]);
  const [publicFaqs, setPublicFaqs] = useState<FaqRecord[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [sections, setSections] = useState<Record<string, SectionContent>>({});
  const [contentError, setContentError] = useState("");
  const [homePage, setHomePage] = useState<{ title: string; seo_description: string } | null>(null);
  const serviceCards = isSupabaseConfigured
    ? publicServices.map((service, index) => ({
        number: String(index + 1).padStart(2, "0"),
        slug: service.slug,
        name: service.name,
        description: service.short_description,
        image: service.image_url ?? "",
        alt: `Imagem ilustrativa do serviço ${service.name}`,
        tag: service.name.toUpperCase(),
      }))
    : services;
  const faqItems = isSupabaseConfigured
    ? publicFaqs.map((faq) => ({ question: faq.question, answer: faq.answer }))
    : faqs;
  const hero = sections.hero ?? {};
  const serviceSection = sections.services ?? {};
  const about = sections.about ?? {};
  const testimonialsSection = sections.testimonials ?? {};
  const faqSection = sections.faq ?? {};
  const finalCta = sections["final-cta"] ?? {};
  const heroLines = splitSectionLines(hero.title ?? "SEU ESTILO.\nSEM PEDIR\nLICENÇA.");
  const serviceTitleLines = serviceSection.title
    ? splitSectionLines(serviceSection.title)
    : null;

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    async function loadContent() {
      try {
        const [servicesResult, faqsResult, testimonialsResult, homePage] =
          await Promise.all([
            listPublicServices(),
            listPublicFaqs(),
            listPublicTestimonials(),
            getPublicPage("inicio"),
          ]);
        const sectionRows: PageSectionRecord[] = homePage
          ? await listPublicSections(homePage.id)
          : [];

        if (!active) return;
        setPublicServices(servicesResult);
        setPublicFaqs(faqsResult);
        setTestimonials(testimonialsResult);
        setHomePage(homePage);
        setSections(
          Object.fromEntries(
            sectionRows.map((section) => [
              section.section_key,
              toSectionContent(section.content),
            ]),
          ),
        );
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : "Falha ao carregar o conteúdo.";
        setContentError(message);
        console.error("Falha ao carregar conteúdo público:", message);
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
              scrollTrigger: {
                trigger: element,
                start: "top 88%",
                once: true,
              },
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
        title={homePage?.title ?? "Barba e cabelo sem fórmula"}
        description={homePage?.seo_description ?? "Barbearia autoral especializada em cabelo e barba."}
      />
      <main className="home-page">
        <section id="inicio" className="hero-section">
          <div
            className="hero-photo"
            aria-hidden="true"
            style={
              hero.image_url
                ? { backgroundImage: `url("${hero.image_url}")` }
                : undefined
            }
          />
          <div className="hero-scrim" aria-hidden="true" />
          <div className="shell hero-content">
            <div className="hero-copy" data-reveal>
              <p className="eyebrow"><span /> {hero.eyebrow ?? "BARBA & CABELO, SEM FÓRMULA"}</p>
              <h1>
                {heroLines.map((line, index) => (
                  <Fragment key={`${line}-${index}`}>
                    {index === 1 ? <span>{line}</span> : line}
                    {index < heroLines.length - 1 && <br />}
                  </Fragment>
                ))}
              </h1>
              <p className="hero-description">
                {hero.body ??
                  "Um corte que combina com você. Uma barba no seu desenho. Atendimento com atenção do primeiro papo ao último detalhe."}
              </p>
              <div className="hero-actions">
                <a className="button" href={safeHref(hero.cta_href, "#agendamento")} data-analytics="home-booking">
                  {hero.cta_label ?? "Marcar meu horário"} <ArrowRight size={17} />
                </a>
                <a className="text-link" href="#servicos">
                  Conheça os serviços <ArrowDown size={15} />
                </a>
              </div>
              <div className="hero-note">
                <span className="status-dot" />
                <span>SEU PRÓXIMO CORTE COMEÇA AQUI</span>
              </div>
            </div>

            <div className="hero-stamp" aria-label="Seu estilo, suas regras">
              <span>SEU ESTILO</span>
              <span>SUAS REGRAS</span>
              <Scissors size={19} />
            </div>
            <a href="#servicos" className="scroll-cue" aria-label="Rolar para serviços">
              <span>DESÇA E ENCONTRE SEU CORTE</span>
              <ArrowDown size={15} />
            </a>
          </div>
        </section>

        <section className="ticker" aria-label="Especialidades">
          <Marquee className="ticker-track">
            {["CORTE COM INTENÇÃO", "BARBA NO DESENHO", "ATITUDE NO ESPELHO", "SEU ESTILO, SEM RECEITA"].map(
              (item) => (
                <span className="ticker-item" key={item}>
                  {item}<span className="ticker-star">✳</span>
                </span>
              ),
            )}
          </Marquee>
        </section>

        <section id="servicos" className="section services-section">
          <div className="shell">
            <div className="section-heading" data-reveal>
              <div>
                <p className="eyebrow"><span /> O QUE A GENTE FAZ</p>
                <h2>{serviceTitleLines
                  ? serviceTitleLines.map((line, index) => (
                      <Fragment key={`${line}-${index}`}>
                        {index > 0 && <br />}
                        {index === 1 ? <span>{line}</span> : line}
                      </Fragment>
                    ))
                  : <>O ritual é seu.<br /><span>O cuidado é nosso.</span></>}
                </h2>
              </div>
              <p className="section-intro">
                {serviceSection.body ??
                  "Sem corte pronto de catálogo. A gente conversa, entende o que você quer e trabalha cada detalhe até ficar com a sua cara."}
              </p>
            </div>

            <div className="service-grid">
              {serviceCards.map((service) => (
                <article className="service-card" data-reveal key={service.number}>
                  <div className="service-image-wrap">
                    {service.image && (
                      <img className="service-image" src={service.image} alt={service.alt} loading="lazy" />
                    )}
                    <span className="service-tag">{service.tag}</span>
                    <span className="service-number">{service.number}</span>
                  </div>
                  <div className="service-copy">
                    <div className="flex items-start justify-between gap-4">
                      <h3><Link to={`/servicos/${service.slug}`}>{service.name}</Link></h3>
                      <span className="service-arrow"><ArrowUpRight size={17} /></span>
                    </div>
                    <p>{service.description}</p>
                    <Link to={`/servicos/${service.slug}`} className="service-link" data-analytics={`service-${service.slug}`}>
                      QUERO ESSE <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
            {contentError && <p className="content-error" role="alert">{contentError}</p>}
          </div>
        </section>

        <section id="essencia" className="section essence-section">
          <div className="shell essence-grid">
            <div className="essence-image" data-reveal>
              <img
                src={about.image_url ?? "https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=1200&q=85"}
                alt="Detalhes e ferramentas de uma barbearia"
                loading="lazy"
              />
              <div className="image-caption">
                <span>DETALHE POR DETALHE</span>
                <Scissors size={20} />
              </div>
              <span className="image-index">F.B / 001</span>
            </div>
            <div className="essence-copy" data-reveal>
              <p className="eyebrow"><span /> A CASA</p>
              <h2>{about.title ?? <>Mais que passar a máquina.<br /><em>É entender quem senta.</em></>}</h2>
              <p className="essence-lead">
                {about.body ?? "Aqui, o espelho não dita regra. O papo abre espaço para descobrir o que combina com sua rotina, seu cabelo e seu jeito de chegar."}
              </p>
              <ul className="promise-list">
                <li><Check size={16} /><span><b>Primeiro, a conversa.</b> Alinhamos a ideia antes da tesoura.</span></li>
                <li><Check size={16} /><span><b>Seu rosto, seu desenho.</b> O acabamento acompanha seus traços.</span></li>
                <li><Check size={16} /><span><b>Sem pressa no detalhe.</b> Porque o final faz diferença.</span></li>
              </ul>
              <a className="text-link essence-link" href="#agendamento">
                VEM CONHECER A CASA <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </section>

        <section id="experiencia" className="section proof-section">
          <div className="shell">
            <div className="proof-intro" data-reveal>
              <p className="eyebrow"><span /> SEM HISTÓRIA INVENTADA</p>
              <h2>{testimonialsSection.title ?? <>O resultado fala<br /><span>quando é de verdade.</span></>}</h2>
              <p>
                Cada atendimento começa entendendo você. A experiência fica
                nos detalhes: escuta, técnica e acabamento bem feito.
              </p>
            </div>
            <div className="proof-grid">
              <article className="proof-card proof-card-featured" data-reveal>
                <div className="proof-icon"><ShieldCheck size={21} /></div>
                <span className="proof-index">01 / CONFIANÇA</span>
                <h3>Você participa<br />do resultado.</h3>
                <p>Referência, conversa e alinhamento antes de começar.</p>
                <div className="proof-rule" />
                <span className="proof-foot">SEM SURPRESA. SÓ SEU ESTILO.</span>
              </article>
              <article className="proof-card" data-reveal>
                <div className="proof-icon"><Sparkles size={21} /></div>
                <span className="proof-index">02 / TÉCNICA</span>
                <h3>Acabamento<br />que tem intenção.</h3>
                <p>Proporção e cuidado em cada linha do corte e da barba.</p>
                <div className="proof-rule" />
                <span className="proof-foot">CADA DETALHE NO LUGAR.</span>
              </article>
              <article className="proof-card" data-reveal>
                <div className="proof-icon"><Clock3 size={21} /></div>
                <span className="proof-index">03 / SEU TEMPO</span>
                <h3>Um horário<br />pra você.</h3>
                <p>Combine seu atendimento com antecedência pelo WhatsApp.</p>
                <div className="proof-rule" />
                <span className="proof-foot">MARQUE NO SEU RITMO.</span>
              </article>
            </div>
            {testimonials.length > 0 ? (
              <div className="testimonial-grid">
                {testimonials.map((testimonial) => (
                  <blockquote className="testimonial-card" key={testimonial.id}>
                    <p>“{testimonial.quote}”</p>
                    <footer>{testimonial.client_name} <span>{"★".repeat(testimonial.rating)}</span></footer>
                  </blockquote>
                ))}
              </div>
            ) : (
              <p className="proof-note">Avaliações reais serão exibidas após serem adicionadas e publicadas no painel.</p>
            )}
          </div>
        </section>

        <section className="photo-break" aria-label="Estilo próprio, sem receita">
          <div className="photo-break-bg" />
          <div className="photo-break-content" data-reveal>
            <p>O ESPELHO É SEU.</p>
            <span>AS REGRAS TAMBÉM.</span>
          </div>
        </section>

        <section id="duvidas" className="section faq-section">
          <div className="shell faq-grid">
            <div className="faq-heading" data-reveal>
              <p className="eyebrow"><span /> ANTES DE SENTAR NA CADEIRA</p>
              <h2>{faqSection.title ?? <>Na dúvida?<br /><em>Chama no papo.</em></>}</h2>
              <p>O que você precisa saber antes de marcar seu horário.</p>
              <a href="#agendamento" className="text-link">
                FALAR COM A BARBEARIA <ArrowRight size={15} />
              </a>
            </div>
            <div className="faq-list" data-reveal>
              {faqItems.map((faq, index) => (
                <details className="faq-item" key={faq.question} open={index === 0}>
                  <summary>
                    <span>{faq.question}</span>
                    <span className="faq-plus" aria-hidden="true" />
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="agendamento" className="booking-section">
          <div className="shell booking-grid">
            <div className="booking-copy" data-reveal>
              <p className="eyebrow"><span /> SUA CADEIRA TÁ TE ESPERANDO</p>
              <h2>{finalCta.title ?? <>Pronto pra<br /><em>mudar o corte?</em></>}</h2>
              <p>
                {finalCta.body ?? "Escolha o serviço, a data e um horário disponível. Sua reserva fica pendente até a confirmação."}
              </p>
              <div className="booking-trust">
                <span><Check size={15} /> Cabelo ou barba: 30 minutos</span>
                <span><Check size={15} /> Combo completo: 60 minutos</span>
              </div>
              <div className="booking-location">
                <MapPin size={16} />
                <span>Consulte o endereço ao confirmar seu horário</span>
              </div>
            </div>

            <div className="booking-form" data-reveal>
              <div className="form-topline">
                <span>RESERVE SEU HORÁRIO</span>
                <span className="form-step">SEG–SEX · 9H–18H</span>
              </div>
              <p className="booking-form-intro">Escolha o serviço, dia e horário. A reserva é feita imediatamente e aguarda confirmação.</p>
              <Link className="button form-submit" to="/agendamento">
                {finalCta.button_label ?? "Escolher horário"} <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      </>
  );
}

export default HomePage;
