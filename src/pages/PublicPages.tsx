import { lazy, Suspense, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, MapPin, Scissors } from "lucide-react";
import { PageMeta } from "../components/PageMeta";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { trackEvent } from "../lib/analytics";
import { isSupabaseConfigured } from "../lib/supabase";
import {
  getPublicPage,
  getPublicService,
  listBookingSlots,
  listPublicFaqs,
  listPublicSections,
  listPublicServices,
  reserveBooking,
} from "../services/contentService";
import { useAsyncData } from "../hooks/useAsyncData";
import type { FaqRecord, Json, PageSectionRecord, ServiceRecord } from "../types/database";

type Copy = Record<string, string>;

const GhostFibers = lazy(() => import("../components/ghost-fibers/GhostFibers"));

function readCopy(value: Json): Copy {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}

function PageBanner({ eyebrow, title, body, bodyClassName }: { eyebrow: string; title: ReactNode; body: string; bodyClassName?: string }) {
  return (
    <section className="inner-page-banner">
      <div className="shell">
        <p className="eyebrow"><span /> {eyebrow}</p>
        <h1>{title}</h1>
        <p className={bodyClassName}>{body}</p>
      </div>
    </section>
  );
}

function LoadError({ message }: { message: string }) {
  return <p className="content-error" role="alert">{message}</p>;
}

export function AboutPage() {
  const { data: page, loading, error } = useAsyncData(() => getPublicPage("sobre"), []);
  const { data: sections } = useAsyncData(
    () => page ? listPublicSections(page.id) : Promise.resolve([]),
    [page?.id],
  );
  const intro = sections?.find((section) => section.section_key === "intro");
  const copy = intro ? readCopy(intro.content) : {};

  return (
    <>
      <PageMeta title={page?.title ?? "Sobre a barbearia"} description={page?.seo_description ?? "Conheça a proposta e o cuidado da Fio Bruto Barbearia."} />
      <PageBanner
        eyebrow="A CASA"
        title={copy.title ?? "Seu estilo, suas regras."}
        body={copy.body ?? "Uma conversa antes da tesoura, atenção aos detalhes e um resultado pensado para você."}
      />
      <section className="section inner-content-section">
        <div className="shell inner-copy-grid">
          <div>
            <p className="eyebrow"><span /> NOSSA ESSÊNCIA</p>
            <h2>Mais que passar a máquina.<br /><em>É entender quem senta.</em></h2>
          </div>
          <div className="inner-copy">
            <p>A Fio Bruto é uma barbearia autoral dedicada a cabelo e barba, com atendimento direto, técnica e cuidado no acabamento.</p>
            <p>O primeiro passo é entender o que você quer e como o corte precisa funcionar no seu dia a dia. Sem fórmula pronta e sem pressa no detalhe.</p>
            {loading && <p>Carregando conteúdo...</p>}
            {error && <LoadError message={error} />}
          </div>
        </div>
        <div className="shell inner-cta-row">
          <Link className="button" to="/agendamento">Conheça a casa <ArrowRight size={17} /></Link>
        </div>
      </section>
    </>
  );
}

export function ServicesPage() {
  const { data: services, loading, error } = useAsyncData(listPublicServices, []);
  const { data: page } = useAsyncData(() => getPublicPage("servicos"), []);
  return (
    <>
      <PageMeta title={page?.title ?? "Serviços"} description={page?.seo_description ?? "Cortes, barba e combos da Fio Bruto Barbearia."} />
      <PageBanner eyebrow="SERVIÇOS" title="Seu próximo corte começa aqui." body="Escolha o serviço e fale com a barbearia para combinar seu horário." />
      <section className="section inner-content-section">
        <div className="shell inner-service-grid">
          {services?.map((service) => <ServiceTile key={service.id} service={service} />)}
          {!loading && services?.length === 0 && (
            <p className="empty-state">{isSupabaseConfigured ? "Nenhum serviço publicado no momento." : "Os serviços serão exibidos após a configuração do conteúdo."}</p>
          )}
          {loading && <p>Carregando serviços...</p>}
          {error && <LoadError message={error} />}
        </div>
      </section>
    </>
  );
}

function ServiceTile({ service }: { service: ServiceRecord }) {
  return (
    <article className="inner-service-card">
      {service.image_url ? <img src={service.image_url} alt="" loading="lazy" /> : <div className="inner-service-placeholder"><Scissors /></div>}
      <div className="inner-service-card-copy">
        <p className="eyebrow"><span /> FIO BRUTO / {String(service.sort_order + 1).padStart(2, "0")}</p>
        <h2>{service.name}</h2>
        <p>{service.short_description}</p>
        <Link to={`/servicos/${service.slug}`} className="text-link">DETALHES DO SERVIÇO <ArrowRight size={15} /></Link>
      </div>
    </article>
  );
}

export function ServiceDetailPage() {
  const { slug = "" } = useParams();
  const { data: service, loading, error } = useAsyncData(
    () => getPublicService(slug),
    [slug],
  );

  useEffect(() => {
    if (service) void trackEvent("service_view", `/servicos/${service.slug}`, service.slug);
  }, [service]);

  if (loading) return <main className="admin-message"><p>Carregando serviço...</p></main>;
  if (error) return <main className="admin-message"><LoadError message={error} /></main>;
  if (!service) return <NotFoundPage />;

  return (
    <>
      <PageMeta title={service.name} description={service.short_description} />
      <PageBanner eyebrow="SERVIÇO" title={service.name} body={service.short_description} />
      <section className="section inner-content-section">
        <div className="shell service-detail-grid">
          {service.image_url && <img src={service.image_url} alt="" />}
          <div>
            <p className="eyebrow"><span /> FEITO PARA VOCÊ</p>
            <h2>{service.name}, no seu desenho.</h2>
            <p>{service.body}</p>
            {(service.price !== null || service.duration_minutes !== null) && (
              <p className="service-facts">
                {service.price !== null && <span>R$ {service.price.toFixed(2).replace(".", ",")}</span>}
                {service.duration_minutes !== null && <span>{service.duration_minutes} min</span>}
              </p>
            )}
            <Link className="button" to="/agendamento">Pedir meu horário <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function FaqPage() {
  const { data: faqs, loading, error } = useAsyncData(listPublicFaqs, []);
  const { data: page } = useAsyncData(() => getPublicPage("faq"), []);
  return (
    <>
      <PageMeta title={page?.title ?? "Perguntas frequentes"} description={page?.seo_description ?? "Respostas para as dúvidas sobre serviços e agendamento."} />
      <PageBanner eyebrow="DÚVIDAS" title="Na dúvida? Chama no papo." body="Respostas rápidas para você chegar sabendo o que esperar." />
      <section className="section inner-content-section">
        <div className="shell faq-list inner-faq-list">
          {faqs?.map((faq, index) => <FaqItem faq={faq} key={faq.id} open={index === 0} />)}
          {loading && <p>Carregando dúvidas...</p>}
          {!loading && faqs?.length === 0 && <p className="empty-state">Nenhuma pergunta publicada ainda.</p>}
          {error && <LoadError message={error} />}
        </div>
      </section>
    </>
  );
}

function FaqItem({ faq, open = false }: { faq: FaqRecord; open?: boolean }) {
  return (
    <details className="faq-item" open={open}>
      <summary><span>{faq.question}</span><span className="faq-plus" aria-hidden="true" /></summary>
      <p>{faq.answer}</p>
    </details>
  );
}

export function ContactPage() {
  const { settings } = useSiteSettings();
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedService, setSelectedService] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const fallbackWhatsApp = (import.meta.env.VITE_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  const whatsapp = (settings.whatsapp_number ?? fallbackWhatsApp).replace(/\D/g, "");
  const { data: services } = useAsyncData(listPublicServices, []);
  const { data: page } = useAsyncData(() => getPublicPage("contato"), []);
  const bookableServices = services?.filter((service) =>
    ["cabelo", "barba", "combo-completo"].includes(service.slug),
  ) ?? [];
  const { data: bookingSlots, loading: loadingSlots, error: availabilityError, reload: reloadSlots } =
    useAsyncData(
      () => selectedDate && selectedService
        ? listBookingSlots(selectedDate, selectedService)
        : Promise.resolve([]),
      [selectedDate, selectedService],
    );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccess("");
    setError("");
    if (!selectedTime) {
      setError("Selecione um horário disponível.");
      return;
    }
    if (!isSupabaseConfigured) {
      setError(
        whatsapp.length >= 10
          ? "O formulário ainda não está conectado. Use o link do WhatsApp para falar com a barbearia."
          : "O formulário ainda não está conectado. Configure o Supabase para habilitar o envio.",
      );
      return;
    }

    const form = event.currentTarget;
    const values = new FormData(form);
    setSubmitting(true);
    try {
      await reserveBooking({
        name: String(values.get("name") ?? "").trim(),
        phone: String(values.get("phone") ?? "").trim(),
        service: selectedService,
        date: selectedDate,
        time: selectedTime,
        note: String(values.get("message") ?? "").trim() || null,
      });
      void trackEvent("contact_submit", "/agendamento");
      setSuccess("Horário reservado! Seu agendamento está pendente de confirmação pela barbearia.");
      form.reset();
      setPhone("");
      setSelectedService("");
      setSelectedDate("");
      setSelectedTime("");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Não foi possível enviar sua solicitação.";
      setError(message.includes("acabou de ser reservado")
        ? "Esse horário acabou de ser reservado. Escolha outro disponível."
        : message);
      reloadSlots();
      console.error("Falha ao enviar mensagem de contato:", message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageMeta title={page?.title ?? "Contato e agendamento"} description={page?.seo_description ?? "Peça seu horário com a Fio Bruto Barbearia."} />
      <main className="booking-page">
        <Suspense fallback={null}>
          <GhostFibers
            aria-hidden="true"
            className="booking-page-background"
            glowColor="#8b5cf6"
            lineColor="#dfd1fc"
            secondaryColor="#6f4ac5"
            dpr={1.5}
            mouseInteraction={false}
            pulseOnClick={false}
          />
        </Suspense>
        <div className="booking-page-content">
          <PageBanner
            eyebrow="AGENDE SEU HORÁRIO"
            title={<>Seu próximo corte começa com <em className="booking-title-accent">um horário reservado.</em></>}
            body="Escolha o serviço, a data e um horário disponível. Sua reserva fica pendente até a confirmação da barbearia."
            bodyClassName="booking-banner-description"
          />
          <section className="section inner-content-section" id="contato-form">
            <div className="shell contact-page-grid">
              <div className="contact-details">
                <p className="eyebrow"><span /> RESERVE SEU MOMENTO</p>
                <h2>Seu estilo merece<br /><em>atenção de verdade.</em></h2>
                <p>Escolha seu serviço e reserve um horário disponível. Atendemos de segunda a sexta, das 9h às 18h.</p>
                <div className="booking-trust">
                  <span><ArrowRight size={15} /> Cabelo ou barba: 30 minutos</span>
                  <span><ArrowRight size={15} /> Combo completo: 60 minutos</span>
                  <span><ArrowRight size={15} /> Horário reservado imediatamente</span>
                </div>
                {settings.address && <p className="contact-info"><MapPin size={17} />{settings.address}</p>}
                {settings.contact_phone && <p className="contact-info">{settings.contact_phone}</p>}
                {whatsapp.length >= 10 && (
                  <a className="text-link" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" data-analytics="contact-whatsapp">
                    DÚVIDAS? CHAME NO WHATSAPP <ArrowUpRight size={15} />
                  </a>
                )}
              </div>
              <form className="booking-form contact-form" onSubmit={handleSubmit}>
                <p className="booking-form-intro">Selecione o serviço, a data e o horário para reservar.</p>
                <label htmlFor="contact-name">Como podemos te chamar?</label>
                <input id="contact-name" name="name" autoComplete="name" placeholder="Seu nome" minLength={2} maxLength={100} required />
                <label htmlFor="contact-phone">Qual seu WhatsApp?</label>
                <input id="contact-phone" name="phone" type="tel" autoComplete="tel" inputMode="numeric" placeholder="(51) 99999-9999" value={phone}
                  onChange={(event) => setPhone(formatCellphone(event.target.value))}
                  pattern={"\\(\\d{2}\\) \\d{5}-\\d{4}"} minLength={15} maxLength={15}
                  title="Informe um celular no formato (51) 99999-9999" required />
                <label htmlFor="contact-service">Serviço desejado</label>
                <select id="contact-service" name="service" value={selectedService} required
                  onChange={(event) => { setSelectedService(event.target.value); setSelectedTime(""); }}>
                  <option value="">Selecione o serviço</option>
                  {bookableServices.map((service) => <option key={service.id} value={service.slug}>{service.name} · {service.slug === "combo-completo" ? "60" : "30"} min</option>)}
                </select>
                <label htmlFor="booking-date">Data</label>
                <input id="booking-date" name="date" type="date" min={todayInSaoPaulo()} value={selectedDate} required
                  onChange={(event) => { setSelectedDate(event.target.value); setSelectedTime(""); }} />
                <p className="booking-slot-label" id="booking-time-label">Horário</p>
                <div className="booking-slot-grid" role="group" aria-labelledby="booking-time-label" aria-busy={loadingSlots}>
                  {!selectedService || !selectedDate ? <p className="booking-slot-message">Selecione serviço e data</p> :
                    loadingSlots ? <p className="booking-slot-message">Consultando horários...</p> :
                      availabilityError ? <p className="booking-slot-message">Não foi possível carregar os horários</p> :
                        bookingSlots?.length ? bookingSlots.map(({ slot, available }) => (
                          <button className={`booking-slot${available ? "" : " booking-slot-reserved"}`} key={slot}
                            type="button" disabled={!available || submitting} aria-pressed={selectedTime === slot}
                            aria-label={`${slot}, ${available ? "disponível" : "reservado"}`}
                            onClick={() => setSelectedTime(slot)}>
                            <span className="booking-slot-time">{slot}</span>
                            {!available && <span className="booking-slot-status">Reservado</span>}
                          </button>
                        )) : <p className="booking-slot-message">Sem horários disponíveis</p>}
                </div>
                {availabilityError && <p className="form-message form-error" role="alert">Não foi possível consultar os horários: {availabilityError}</p>}
                <label htmlFor="contact-message">Observação <span className="optional-label">Opcional</span></label>
                <textarea id="contact-message" name="message" rows={3} maxLength={4000} placeholder="Algum detalhe importante para o atendimento?" />
                <button className="button form-submit" type="submit" disabled={submitting}>
                  {submitting ? "Reservando..." : "Reservar meu horário"} <ArrowRight size={17} />
                </button>
                {success && <p className="form-message form-success" role="status">{success}</p>}
                {error && <p className="form-message form-error" role="alert">{error}</p>}
                <p className="form-privacy">Seu horário será reservado como pendente até a confirmação da barbearia.</p>
              </form>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

function formatCellphone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (!digits) return "";
  if (digits.length <= 2) return `(${digits}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}${digits.length > 7 ? `-${digits.slice(7)}` : ""}`;
}

function todayInSaoPaulo() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function CmsPage() {
  const { slug = "" } = useParams();
  const { data: page, loading, error } = useAsyncData(() => getPublicPage(slug), [slug]);
  const { data: sections } = useAsyncData(
    () => page ? listPublicSections(page.id) : Promise.resolve([]),
    [page?.id],
  );

  if (loading) return <main className="admin-message"><p>Carregando página...</p></main>;
  if (error) return <main className="admin-message"><LoadError message={error} /></main>;
  if (!page) return <NotFoundPage />;

  return (
    <>
      <PageMeta title={page.title} description={page.seo_description} />
      <PageBanner eyebrow={page.name.toUpperCase()} title={page.title} body="" />
      <section className="section inner-content-section">
        <div className="shell cms-sections">
          {sections?.map((section) => <CmsSection key={section.id} section={section} />)}
          <Link className="button" to="/agendamento">Fale com a barbearia <ArrowRight size={17} /></Link>
        </div>
      </section>
    </>
  );
}

function CmsSection({ section }: { section: PageSectionRecord }) {
  const content = readCopy(section.content);
  return (
    <article className="cms-public-section">
      {content.image_url && <img src={content.image_url} alt="" loading="lazy" />}
      {content.eyebrow && <p className="eyebrow"><span /> {content.eyebrow}</p>}
      {content.title && <h2>{content.title}</h2>}
      {content.body && <p>{content.body}</p>}
      {content.cta_label && content.cta_href && content.cta_href.startsWith("/") && !content.cta_href.startsWith("//") && (
        <Link className="button" to={content.cta_href}>{content.cta_label} <ArrowRight size={17} /></Link>
      )}
    </article>
  );
}

export function NotFoundPage() {
  return (
    <>
      <PageMeta title="Página não encontrada" description="Esta página não foi encontrada." />
      <main className="admin-message">
        <p className="eyebrow"><span /> 404</p>
        <h1>Essa página não está por aqui.</h1>
        <Link className="button" to="/">Voltar ao início <ArrowRight size={17} /></Link>
      </main>
    </>
  );
}
