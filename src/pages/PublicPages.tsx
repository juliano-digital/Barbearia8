import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, Clock3, MapPin, PackageOpen, Scissors } from "lucide-react";
import { PageMeta } from "../components/PageMeta";
import HoloMosaic from "../components/holo-mosaic/HoloMosaic";
import LightTunnel from "../components/light-tunnel/LightTunnel";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { formatBusinessHours, safeSiteHref } from "../lib/siteContent";
import { trackEvent } from "../lib/analytics";
import { isSupabaseConfigured } from "../lib/supabase";
import {
  isBookableService,
  normalizeBookingPhone,
  readLocalBookings,
  saveLocalBooking,
  type LocalBooking,
} from "../lib/localBookings";
import {
  getPublicPage,
  getPublicService,
  listBookingSlots,
  listPublicFaqs,
  listPublicSections,
  listPublicServices,
  listPublicStoreProducts,
  reserveBooking,
  submitContactMessage,
} from "../services/contentService";
import { useAsyncData } from "../hooks/useAsyncData";
import type { FaqRecord, Json, PageSectionRecord, ServiceRecord } from "../types/database";

type Copy = Record<string, string>;

function readCopy(value: Json): Copy {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}

function useEditablePage(slug: string) {
  const { data: page, loading, error } = useAsyncData(() => getPublicPage(slug), [slug]);
  const { data: sections } = useAsyncData(
    () => page ? listPublicSections(page.id) : Promise.resolve([]),
    [page?.id],
  );
  const intro = sections?.find((section) => section.section_key === "intro");
  return {
    page,
    sections: sections ?? [],
    intro,
    copy: intro ? readCopy(intro.content) : {},
    loading,
    error,
  };
}

function copyText(copy: Copy, key: string, fallback: string) {
  return copy[key] ?? fallback;
}

function ContentLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const safeHref = safeSiteHref(href);
  return safeHref.startsWith("https:")
    ? <a className={className} href={safeHref} target="_blank" rel="noreferrer">{children}</a>
    : <Link className={className} to={safeHref}>{children}</Link>;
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
  const { page, copy, loading, error, intro } = useEditablePage("sobre");

  return (
    <>
      <PageMeta title={page?.title ?? "Sobre a barbearia"} description={page?.seo_description ?? "Conheça a proposta e o cuidado da Fio Bruto Barbearia."} />
      {intro && <PageBanner
        eyebrow={copyText(copy, "eyebrow", "A CASA")}
        title={copyText(copy, "title", "Seu estilo, suas regras.")}
        body={copyText(copy, "body", "Uma conversa antes da tesoura, atenção aos detalhes e um resultado pensado para você.")}
      />}
      {intro && <section className="section inner-content-section">
        {copy.image_url && <img className="shell about-page-image" src={copy.image_url} alt={copy.image_alt ?? ""} loading="lazy" />}
        <div className="shell inner-copy-grid">
          <div>
            <p className="eyebrow"><span /> {copyText(copy, "section_eyebrow", "NOSSA ESSÊNCIA")}</p>
            <h2>{copyText(copy, "section_title", "Mais que passar a máquina. É entender quem senta.")}</h2>
          </div>
          <div className="inner-copy">
            <p>{copyText(copy, "paragraph_one", "A Fio Bruto é uma barbearia autoral dedicada a cabelo e barba, com atendimento direto, técnica e cuidado no acabamento.")}</p>
            <p>{copyText(copy, "paragraph_two", "O primeiro passo é entender o que você quer e como o corte precisa funcionar no seu dia a dia. Sem fórmula pronta e sem pressa no detalhe.")}</p>
            {loading && <p>Carregando conteúdo...</p>}
            {error && <LoadError message={error} />}
          </div>
        </div>
        <div className="shell inner-cta-row">
          <ContentLink className="button" href={copyText(copy, "cta_href", "/agendamento")}>{copyText(copy, "cta_label", "Conheça a casa")} <ArrowRight size={17} /></ContentLink>
        </div>
      </section>}
    </>
  );
}

export function ServicesPage() {
  const { data: services, loading, error } = useAsyncData(listPublicServices, []);
  const { page, copy, intro } = useEditablePage("servicos");
  return (
    <>
      <PageMeta title={page?.title ?? "Serviços"} description={page?.seo_description ?? "Cortes, barba e combos da Fio Bruto Barbearia."} />
      <main className="services-light-page">
        <div className="services-light-content">
          {intro && <PageBanner
            eyebrow={copyText(copy, "eyebrow", "SERVIÇOS")}
            title={copyText(copy, "title", "Técnica no detalhe. Estilo com identidade.")}
            body={copyText(copy, "body", "Conheça os serviços da barbearia e encontre o cuidado que combina com você.")}
          />}
          <section className="section inner-content-section">
            <div className="shell inner-service-grid">
              {services?.map((service) => (
                <ServiceTile
                  key={service.id}
                  service={service}
                  detailsLabel={copyText(copy, "details_label", "DETALHES DO SERVIÇO")}
                  bookingLabel={copyText(copy, "booking_label", "AGENDAR HORÁRIO")}
                />
              ))}
              {!loading && services?.length === 0 && (
                <p className="empty-state">{copyText(copy, "empty_label", isSupabaseConfigured ? "Nenhum serviço publicado no momento." : "Os serviços serão exibidos após a configuração do conteúdo.")}</p>
              )}
              {loading && <p>Carregando serviços...</p>}
              {error && <LoadError message={error} />}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

function ServiceTile({ service, detailsLabel, bookingLabel }: { service: ServiceRecord; detailsLabel: string; bookingLabel: string }) {
  return (
    <article className="inner-service-card">
      {service.image_url ? <img src={service.image_url} alt={`${service.name} na Fio Bruto Barbearia`} loading="lazy" /> : <div className="inner-service-placeholder" aria-hidden="true"><Scissors /></div>}
      <div className="inner-service-card-copy">
        <p className="eyebrow"><span /> FIO BRUTO / {String(service.sort_order + 1).padStart(2, "0")}</p>
        <h2>{service.name}</h2>
        <p>{service.short_description}</p>
        {(service.price !== null || service.duration_minutes !== null) && (
          <p className="service-facts">
            {service.price !== null && <span>R$ {service.price.toFixed(2).replace(".", ",")}</span>}
            {service.duration_minutes !== null && <span>{service.duration_minutes} min</span>}
          </p>
        )}
        <Link to={`/servicos/${service.slug}`} className="text-link">{detailsLabel} <ArrowRight size={15} /></Link>
        <Link to="/agendamento" className="text-link service-booking-link">{bookingLabel} <ArrowRight size={15} /></Link>
      </div>
    </article>
  );
}

export function ServiceDetailPage() {
  const { slug = "" } = useParams();
  const { copy } = useEditablePage("servicos");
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
      <PageBanner eyebrow={copyText(copy, "detail_eyebrow", "SERVIÇO")} title={service.name} body={service.short_description} />
      <section className="section inner-content-section">
        <div className="shell service-detail-grid">
          {service.image_url && <img src={service.image_url} alt="" />}
          <div>
            <p className="eyebrow"><span /> {copyText(copy, "detail_content_eyebrow", "FEITO PARA VOCÊ")}</p>
            <h2>{copyText(copy, "detail_heading", "{servico}, no seu desenho.").replaceAll("{servico}", service.name)}</h2>
            <p>{service.body}</p>
            {(service.price !== null || service.duration_minutes !== null) && (
              <p className="service-facts">
                {service.price !== null && <span>R$ {service.price.toFixed(2).replace(".", ",")}</span>}
                {service.duration_minutes !== null && <span>{service.duration_minutes} min</span>}
              </p>
            )}
            <Link className="button" to="/agendamento">{copyText(copy, "detail_cta_label", "Pedir meu horário")} <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function FaqPage() {
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");
  const [phone, setPhone] = useState("");
  const { data: faqs, loading, error } = useAsyncData(listPublicFaqs, []);
  const { page, copy, intro } = useEditablePage("faq");

  async function handleQuestionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccess("");
    setFormError("");

    if (!isSupabaseConfigured) {
      setFormError("O envio de dúvidas ainda não está configurado. Tente novamente mais tarde.");
      return;
    }

    const form = event.currentTarget;
    const values = new FormData(form);
    setSubmitting(true);
    try {
      await submitContactMessage({
        name: String(values.get("name") ?? "").trim(),
        phone: String(values.get("phone") ?? "").trim(),
        service: null,
        message: String(values.get("message") ?? "").trim(),
      });
      void trackEvent("contact_submit", "/faq");
      setSuccess("Dúvida enviada. A barbearia entrará em contato pelo telefone informado.");
      form.reset();
      setPhone("");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Não foi possível enviar sua dúvida.";
      setFormError("Não foi possível enviar sua dúvida. Tente novamente.");
      console.error("Falha ao enviar dúvida:", message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageMeta title={page?.title ?? "Perguntas frequentes"} description={page?.seo_description ?? "Respostas para as dúvidas sobre serviços e agendamento."} />
      <main className="faq-page">
        <LightTunnel
          className="faq-page-background"
          cableColor="#00e6a0"
          pulseColor="#b8f52a"
          tunnelColor="#00e6a0"
          tunnelOpacity={0.12}
          cableCount={42}
          pulseDensity={0.35}
          speed={0.08}
          pulseSpeed={1.4}
          glow={0.85}
          brightness={0.85}
          opacity={0.55}
          mouseInteraction={false}
          clickSurge={false}
        />
        <div className="faq-page-content">
          {intro && <PageBanner
            eyebrow={copyText(copy, "eyebrow", "DÚVIDAS")}
            title={copyText(copy, "title", "O que você precisa saber.")}
            body={copyText(copy, "body", "Encontre respostas para as perguntas mais comuns ou envie sua dúvida diretamente para a barbearia.")}
          />}
          <section className="section inner-content-section">
            <div className="shell faq-page-grid">
              <div className="faq-list inner-faq-list">
                {faqs?.map((faq, index) => <FaqItem faq={faq} key={faq.id} open={index === 0} />)}
                {loading && <p>Carregando dúvidas...</p>}
                {!loading && faqs?.length === 0 && <p className="empty-state">Nenhuma pergunta publicada ainda.</p>}
                {error && <LoadError message={error} />}
              </div>
              <form className="booking-form faq-question-form" onSubmit={handleQuestionSubmit}>
                <p className="eyebrow"><span /> {copyText(copy, "form_eyebrow", "FALE COM A GENTE")}</p>
                <h2>{copyText(copy, "form_title", "Ficou com alguma dúvida?")}</h2>
                <p className="booking-form-intro">{copyText(copy, "form_body", "Preencha seus dados e escreva sua pergunta. Nossa equipe responderá pelo telefone informado.")}</p>
                <label htmlFor="faq-name">{copyText(copy, "name_label", "Nome")}</label>
                <input id="faq-name" name="name" autoComplete="name" placeholder={copyText(copy, "name_placeholder", "Seu nome")} minLength={2} maxLength={100} required />
                <label htmlFor="faq-phone">{copyText(copy, "phone_label", "Telefone")}</label>
                <input
                  id="faq-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="numeric"
                  placeholder={copyText(copy, "phone_placeholder", "(51) 99999-9999")}
                  value={phone}
                  onChange={(event) => setPhone(formatPhoneNumber(event.target.value))}
                  pattern={"\\(\\d{2}\\) (?:\\d{4}-\\d{4}|\\d{5}-\\d{4})"}
                  minLength={14}
                  maxLength={15}
                  title="Informe um telefone com DDD, por exemplo (51) 3333-4444 ou (51) 99999-9999"
                  required
                />
                <label htmlFor="faq-message">{copyText(copy, "message_label", "Sua dúvida")}</label>
                <textarea id="faq-message" name="message" rows={5} minLength={5} maxLength={4000} placeholder={copyText(copy, "message_placeholder", "Escreva sua pergunta aqui...")} required />
                <button className="button form-submit" type="submit" disabled={submitting}>
                  {submitting ? "Enviando..." : copyText(copy, "submit_label", "Enviar dúvida")} <ArrowRight size={17} />
                </button>
                {success && <p className="form-message form-success" role="status">{success}</p>}
                {formError && <p className="form-message form-error" role="alert">{formError}</p>}
              </form>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

export function ShopPage() {
  const { settings } = useSiteSettings();
  const fallbackWhatsApp = (import.meta.env.VITE_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  const whatsapp = (settings.whatsapp_number ?? fallbackWhatsApp).replace(/\D/g, "");
  const { data: products, loading, error } = useAsyncData(listPublicStoreProducts, []);
  const { page, copy, intro } = useEditablePage("loja");

  return (
    <>
      <PageMeta title={page?.title ?? "Loja"} description={page?.seo_description ?? "Produtos da Fio Bruto Barbearia."} />
      {intro && <PageBanner
        eyebrow={copyText(copy, "eyebrow", "LOJA FIO BRUTO")}
        title={copyText(copy, "title", "Seu cuidado continua em casa.")}
        body={copyText(copy, "body", "Acompanhe por aqui os produtos selecionados para completar sua rotina de cuidados.")}
      />}
      <section className="section inner-content-section shop-section">
        <div className="shell shop-products-section">
          {intro && <div className="shop-carousel-heading">
            <p className="eyebrow"><span /> {copyText(copy, "section_eyebrow", "SELEÇÃO FIO BRUTO")}</p>
            <h2>{copyText(copy, "section_title", "Cuide do seu estilo.")}</h2>
            <p>{copyText(copy, "section_body", "Produtos para cabelo, barba e para vestir a identidade da casa.")}</p>
          </div>}
          {loading && <p className="shop-feedback" role="status">Carregando produtos...</p>}
          {error && <p className="shop-feedback shop-feedback-error" role="alert">Não foi possível carregar os produtos. Tente novamente mais tarde.</p>}
          {!loading && !error && products?.length === 0 && (
            <div className="shop-empty-state">
              <div className="shop-empty-icon" aria-hidden="true"><PackageOpen size={28} /></div>
              <p className="eyebrow"><span /> {copyText(copy, "empty_eyebrow", "CATÁLOGO")}</p>
              <h2>{copyText(copy, "empty_title", "Nenhum produto por aqui, por enquanto.")}</h2>
              <p>{copyText(copy, "empty_body", "Estamos preparando uma seleção especial para completar sua rotina de cuidados.")}</p>
            </div>
          )}
          {!error && products && products.length > 0 && (
            <div className="shop-product-grid">
              {products.map((product) => {
                const available = product.is_available && product.stock_quantity > 0;
                const formattedPrice = product.price.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                });
                const purchaseMessage = encodeURIComponent(
                  `Olá! Quero comprar ${product.title} por ${formattedPrice}.`,
                );
                return (
                  <article className="shop-product-card" key={product.id}>
                    <div className="shop-product-image">
                      <img src={product.image_url} alt={product.title} loading="lazy" />
                      <span className={available ? "shop-stock-status" : "shop-stock-status unavailable"}>
                        {available ? "Disponível" : "Indisponível"}
                      </span>
                    </div>
                    <div className="shop-product-copy">
                      <h3>{product.title}</h3>
                      <p>{product.description}</p>
                      <div className="shop-product-meta">
                        <strong>{formattedPrice}</strong>
                        <span>{available ? `${product.stock_quantity} em estoque` : "Consulte em breve"}</span>
                      </div>
                      {available && whatsapp.length >= 10 && whatsapp.length <= 15 ? (
                        <a
                          className="button button-small shop-buy-button"
                          href={`https://wa.me/${whatsapp}?text=${purchaseMessage}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Comprar ${product.title} pelo WhatsApp`}
                        >
                          Comprar <ArrowUpRight size={15} />
                        </a>
                      ) : (
                        <button className="button button-small shop-buy-button" type="button" disabled>
                          {!available ? "Indisponível" : "WhatsApp não configurado"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export function MyBookingsPage() {
  const [phone, setPhone] = useState("");
  const [bookings, setBookings] = useState<LocalBooking[]>([]);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const { page, copy, intro } = useEditablePage("meushorarios");
  const { data: services } = useAsyncData(listPublicServices, []);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSearched(false);

    const phoneDigits = normalizeBookingPhone(phone);
    if (phoneDigits.length !== 11) {
      setError("Informe o mesmo celular com DDD usado no agendamento.");
      return;
    }

    try {
      const matches = readLocalBookings()
        .filter((booking) => booking.phone === phoneDigits)
        .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
      setBookings(matches);
      setSearched(true);
    } catch (reason) {
      const message = reason instanceof Error
        ? reason.message
        : "Não foi possível consultar os horários salvos neste navegador.";
      setError(message);
      console.error("Falha ao consultar os agendamentos locais:", reason);
    }
  }

  return (
    <main className="spectral-bookings-page">
      <PageMeta title={page?.title ?? "Meus horários"} description={page?.seo_description ?? "Consulte neste aparelho os horários que você agendou na Fio Bruto Barbearia."} />
      <HoloMosaic
        className="meus-horarios-background"
        color="#080a09"
        metalColor="#00e6a0"
        spectrum="cool"
        tileSize={1.05}
        gap={0.18}
        intensity={0.7}
        saturation={0.55}
        ripple={0.45}
        glitter={0.4}
        sheen={0.55}
        speed={0.35}
        opacity={0.65}
        dpr={1.5}
        mouseInteraction={false}
        flipOnClick={false}
      />
      <div className="spectral-bookings-content">
        {intro && <PageBanner
          eyebrow={copyText(copy, "eyebrow", "SEUS AGENDAMENTOS")}
          title={copyText(copy, "title", "Meus horários.")}
          body={copyText(copy, "body", "Consulte os agendamentos feitos neste navegador usando o mesmo telefone informado na reserva.")}
        />}
        <section className="section inner-content-section">
          <div className="shell my-bookings-page">
            <form className="booking-form my-bookings-lookup" onSubmit={handleSearch}>
              <p className="eyebrow"><span /> {copyText(copy, "form_eyebrow", "CONSULTA LOCAL")}</p>
              <h2>{copyText(copy, "form_title", "Encontre seu horário")}</h2>
              <p className="booking-form-intro">
                {copyText(copy, "form_body", "Digite o celular usado ao agendar. A busca considera apenas as reservas guardadas neste navegador.")}
              </p>
              <label htmlFor="my-bookings-phone">{copyText(copy, "phone_label", "Celular com DDD")}</label>
              <input
                id="my-bookings-phone"
                type="tel"
                autoComplete="tel"
                inputMode="numeric"
                placeholder={copyText(copy, "phone_placeholder", "(51) 99999-9999")}
                value={phone}
                onChange={(event) => setPhone(formatCellphone(event.target.value))}
                pattern={"\\(\\d{2}\\) \\d{5}-\\d{4}"}
                minLength={15}
                maxLength={15}
                title="Informe o celular no formato (51) 99999-9999"
                aria-describedby="my-bookings-help"
                required
              />
              <p className="my-bookings-help" id="my-bookings-help">
                {copyText(copy, "security_note", "Sem código SMS, isto não verifica a identidade: quem usar este navegador e souber o telefone poderá consultar a lista. Os horários não sincronizam com outros aparelhos e são removidos se os dados do navegador forem apagados.")}
              </p>
              <button className="button form-submit" type="submit">
                {copyText(copy, "submit_label", "Buscar horários")} <ArrowRight size={17} />
              </button>
              {error && <p className="form-message form-error" role="alert">{error}</p>}
            </form>

            {searched && (
              <section className="my-bookings-results" aria-live="polite">
                <p className="eyebrow"><span /> {bookings.length ? copyText(copy, "results_found_label", "HORÁRIOS ENCONTRADOS") : copyText(copy, "results_empty_label", "NENHUM HORÁRIO ENCONTRADO")}</p>
                {bookings.length ? (
                  <div className="my-bookings-list">
                    {bookings.map((booking) => (
                      <article className="my-booking-card" key={booking.id}>
                        <div>
                          <p className="eyebrow"><span /> SERVIÇO</p>
                          <h2>{services?.find((service) => service.slug === booking.service)?.name ?? bookingServiceLabel(booking.service)}</h2>
                        </div>
                        <div className="my-booking-time">
                          <p><CalendarDays size={17} /><time dateTime={`${booking.date}T${booking.time}`}>{formatBookingDate(booking.date)}</time></p>
                          <p><Clock3 size={17} /><time dateTime={`${booking.date}T${booking.time}`}>{booking.time}</time></p>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state my-bookings-empty">
                    <p>{copyText(copy, "empty_message", "Nenhum agendamento deste telefone foi salvo neste navegador.")}</p>
                    <Link className="button button-small" to="/agendamento">{copyText(copy, "booking_cta_label", "Agendar horário")} <ArrowRight size={15} /></Link>
                  </div>
                )}
              </section>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function bookingServiceLabel(service: LocalBooking["service"]) {
  switch (service) {
    case "cabelo":
      return "Cabelo";
    case "barba":
      return "Barba";
    case "combo-completo":
      return "Combo completo";
  }
}

function formatBookingDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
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
  const [savedLocally, setSavedLocally] = useState(false);
  const [phone, setPhone] = useState("");
  const [selectedService, setSelectedService] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const fallbackWhatsApp = (import.meta.env.VITE_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  const whatsapp = (settings.whatsapp_number ?? fallbackWhatsApp).replace(/\D/g, "");
  const { data: services } = useAsyncData(listPublicServices, []);
  const { page, copy, intro } = useEditablePage("contato");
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
    setSavedLocally(false);
    if (!selectedTime) {
      setError("Selecione um horário disponível.");
      return;
    }
    if (!isBookableService(selectedService)) {
      setError("Selecione um serviço válido.");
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
    const bookingPhone = String(values.get("phone") ?? "").trim();
    setSubmitting(true);
    try {
      const bookingId = await reserveBooking({
        name: String(values.get("name") ?? "").trim(),
        phone: bookingPhone,
        service: selectedService,
        date: selectedDate,
        time: selectedTime,
        note: String(values.get("message") ?? "").trim() || null,
      });
      void trackEvent("contact_submit", "/agendamento");
      setSuccess("Horário reservado! Seu agendamento está pendente de confirmação pela barbearia.");
      try {
        saveLocalBooking({
          id: String(bookingId),
          phone: normalizeBookingPhone(bookingPhone),
          date: selectedDate,
          time: selectedTime,
          service: selectedService,
        });
        setSavedLocally(true);
      } catch (reason) {
        setError("A reserva foi criada, mas não foi possível guardá-la neste navegador. Anote os dados do horário.");
        console.error("Falha ao salvar o agendamento neste navegador:", reason);
      }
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
        <div className="booking-page-content">
          {intro && <PageBanner
            eyebrow={copyText(copy, "eyebrow", "AGENDE SEU HORÁRIO")}
            title={copyText(copy, "title", "Seu próximo corte começa com um horário reservado.")}
            body={copyText(copy, "body", "Escolha o serviço, a data e um horário disponível. Sua reserva fica pendente até a confirmação da barbearia.")}
            bodyClassName="booking-banner-description"
          />}
          <section className="section inner-content-section" id="contato-form">
            <div className="shell contact-page-grid">
              {intro && <div className="contact-details">
                <p className="eyebrow"><span /> {copyText(copy, "details_eyebrow", "RESERVE SEU MOMENTO")}</p>
                <h2>{copyText(copy, "details_title", "Seu estilo merece atenção de verdade.")}</h2>
                <p>{copyText(copy, "details_body", "Escolha seu serviço e reserve um horário disponível.")}</p>
                <p className="contact-hours">{formatBusinessHours(settings.global_content)}</p>
                <div className="booking-trust">
                  <span><ArrowRight size={15} /> Cabelo ou barba: 30 minutos</span>
                  <span><ArrowRight size={15} /> Combo completo: 60 minutos</span>
                  <span><ArrowRight size={15} /> Horário reservado imediatamente</span>
                </div>
                {settings.address && <p className="contact-info"><MapPin size={17} />{settings.address}</p>}
                {settings.contact_phone && <p className="contact-info">{settings.contact_phone}</p>}
                {whatsapp.length >= 10 && (
                  <a className="text-link" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" data-analytics="contact-whatsapp">
                    {copyText(copy, "whatsapp_label", "DÚVIDAS? CHAME NO WHATSAPP")} <ArrowUpRight size={15} />
                  </a>
                )}
              </div>}
              <form className="booking-form contact-form" onSubmit={handleSubmit}>
                <p className="booking-form-intro">{copyText(copy, "booking_intro", "Selecione o serviço, a data e o horário para reservar.")}</p>
                <label htmlFor="contact-name">{copyText(copy, "name_label", "Como podemos te chamar?")}</label>
                <input id="contact-name" name="name" autoComplete="name" placeholder={copyText(copy, "name_placeholder", "Seu nome")} minLength={2} maxLength={100} required />
                <label htmlFor="contact-phone">{copyText(copy, "phone_label", "Qual seu WhatsApp?")}</label>
                <input id="contact-phone" name="phone" type="tel" autoComplete="tel" inputMode="numeric" placeholder="(51) 99999-9999" value={phone}
                  onChange={(event) => setPhone(formatCellphone(event.target.value))}
                  pattern={"\\(\\d{2}\\) \\d{5}-\\d{4}"} minLength={15} maxLength={15}
                  title="Informe um celular no formato (51) 99999-9999" required />
                <label htmlFor="contact-service">{copyText(copy, "service_label", "Serviço desejado")}</label>
                <select id="contact-service" name="service" value={selectedService} required
                  onChange={(event) => { setSelectedService(event.target.value); setSelectedTime(""); }}>
                  <option value="">{copyText(copy, "service_placeholder", "Selecione o serviço")}</option>
                  {bookableServices.map((service) => <option key={service.id} value={service.slug}>{service.name} · {service.slug === "combo-completo" ? "60" : "30"} min</option>)}
                </select>
                <label htmlFor="booking-date">{copyText(copy, "date_label", "Data")}</label>
                <input id="booking-date" name="date" type="date" min={todayInSaoPaulo()} value={selectedDate} required
                  onChange={(event) => { setSelectedDate(event.target.value); setSelectedTime(""); }} />
                <p className="booking-slot-label" id="booking-time-label">{copyText(copy, "time_label", "Horário")}</p>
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
                <label htmlFor="contact-message">{copyText(copy, "note_label", "Observação")} <span className="optional-label">{copyText(copy, "optional_label", "Opcional")}</span></label>
                <textarea id="contact-message" name="message" rows={3} maxLength={4000} placeholder={copyText(copy, "note_placeholder", "Algum detalhe importante para o atendimento?")} />
                <button className="button form-submit" type="submit" disabled={submitting}>
                  {submitting ? "Reservando..." : copyText(copy, "booking_button", "Reservar meu horário")} <ArrowRight size={17} />
                </button>
                {success && (
                  <p className="form-message form-success" role="status">
                    {success} {savedLocally && <Link to="/meushorarios">Ver em Meus horários</Link>}
                  </p>
                )}
                {error && <p className="form-message form-error" role="alert">{error}</p>}
                <p className="form-privacy">{copyText(copy, "privacy_note", "Seu horário será reservado como pendente até a confirmação da barbearia.")}</p>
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

function formatPhoneNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (!digits) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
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
      <main className="admin-message public-not-found">
        <p className="eyebrow"><span /> 404</p>
        <h1>Essa página não está por aqui.</h1>
        <Link className="button" to="/">Voltar ao início <ArrowRight size={17} /></Link>
      </main>
    </>
  );
}
