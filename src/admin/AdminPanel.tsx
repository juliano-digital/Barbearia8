import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Clock,
  FileImage,
  FileText,
  HelpCircle,
  Images,
  LogOut,
  MessageSquareQuote,
  PackageOpen,
  Scissors,
  Settings,
} from "lucide-react";
import { ImageUploader } from "../components/ImageUploader";
import { PwaInstallPrompt } from "../components/PwaInstallPrompt";
import { useAsyncData } from "../hooks/useAsyncData";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { requireSupabase, supabase } from "../lib/supabase";
import {
  deleteFaq,
  deleteBooking,
  deletePage,
  deletePageSection,
  deleteService,
  deleteStoreProduct,
  deleteTestimonial,
  getAdminAnalyticsSummary,
  listAdminFaqs,
  listAdminPages,
  listAdminSections,
  listAdminServices,
  listAdminStoreProducts,
  listAdminTestimonials,
  listBookings,
  saveFaq,
  savePage,
  savePageSection,
  saveService,
  saveStoreProduct,
  saveTestimonial,
  updateBookingStatus,
  updateSiteSettings,
} from "../services/contentService";
import type {
  AnalyticsSummary,
  BookingRecord,
  BookingStatus,
  FaqRecord,
  Json,
  PageRecord,
  PageSectionRecord,
  ServiceRecord,
  SiteGlobalContent,
  SiteLink,
  SiteSettings,
  StoreProductRecord,
  TestimonialRecord,
} from "../types/database";

const navigation = [
  { to: "/admin/loja", label: "Loja", icon: PackageOpen },
  { to: "/admin", label: "Visão geral", icon: BarChart3, end: true },
  { to: "/admin/pages", label: "Páginas", icon: FileText },
  { to: "/admin/services", label: "Serviços", icon: Scissors },
  { to: "/admin/faqs", label: "Perguntas", icon: HelpCircle },
  { to: "/admin/testimonials", label: "Depoimentos", icon: MessageSquareQuote },
  { to: "/admin/agendamento", label: "Agendamentos", icon: Clock },
  { to: "/admin/media", label: "Biblioteca de imagens", icon: Images },
  { to: "/admin/settings", label: "Configurações", icon: Settings },
];
const reservedPageSlugs = ["inicio", "sobre", "servicos", "faq", "contato", "agendamento", "loja", "meushorarios", "admin", "login", "pagina"];

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : "Não foi possível concluir a operação.";
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function jsonObject(value: unknown): value is Record<string, Json> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value).every((item) => isJson(item));
}

function isJson(value: unknown): value is Json {
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return true;
  }
  if (Array.isArray(value)) return value.every(isJson);
  if (typeof value !== "object") return false;
  return Object.values(value).every(isJson);
}

function AdminPageHeader({ title, description, children, descriptionClassName }: { title: string; description: string; children?: ReactNode; descriptionClassName?: string }) {
  return (
    <div className="admin-page-header">
      <div>
        <p className="eyebrow"><span /> FIO BRUTO / PAINEL</p>
        <h1>{title}</h1>
        <p className={descriptionClassName}>{description}</p>
      </div>
      {children}
    </div>
  );
}

function AdminNotice({ error, success }: { error?: string; success?: string }) {
  if (error) return <p className="admin-error" role="alert">{error}</p>;
  if (success) return <p className="admin-success" role="status">{success}</p>;
  return null;
}

export function AdminLayout() {
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");

  async function logout() {
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate("/admin/login", { replace: true });
    } catch (reason) {
      const message = messageOf(reason);
      setLogoutError(message);
      console.error("Falha ao encerrar a sessão administrativa:", message);
    }
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-sidebar-brand"><Scissors size={21} /> FIO<span>.</span>BRUTO</Link>
        <p className="admin-sidebar-label">CONTEÚDO DO SITE</p>
        <nav aria-label="Navegação administrativa">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? "admin-nav-link active" : "admin-nav-link"}>
              <Icon size={17} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <PwaInstallPrompt app="admin" />
          {logoutError && <p className="admin-error" role="alert">{logoutError}</p>}
          <Link to="/" className="admin-nav-link"><FileImage size={17} /> Ver site</Link>
          <button type="button" className="admin-nav-link admin-logout" onClick={() => void logout()}><LogOut size={17} /> Sair</button>
        </div>
      </aside>
      <main className="admin-main"><Outlet /></main>
    </div>
  );
}

export function AdminDashboard() {
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - 29);
    return date.toISOString().slice(0, 10);
  });
  const { data: summary, loading, error } = useAsyncData(
    () => getAdminAnalyticsSummary(`${startDate}T00:00:00.000Z`, `${nextDate(endDate)}T00:00:00.000Z`),
    [startDate, endDate],
  );

  return (
    <>
      <AdminPageHeader title="Visão geral" description="Acompanhe o movimento do site e as solicitações de contato.">
        <div className="admin-date-range">
          <label>De <input type="date" value={startDate} max={endDate} onChange={(event) => setStartDate(event.target.value)} /></label>
          <label>Até <input type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} /></label>
        </div>
      </AdminPageHeader>
      {error && <AdminNotice error={error} />}
      {loading && <p>Carregando métricas...</p>}
      {summary && <DashboardMetrics summary={summary} />}
    </>
  );
}

function nextDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + 1));
  return date.toISOString().slice(0, 10);
}

function DashboardMetrics({ summary }: { summary: AnalyticsSummary }) {
  const maxViews = Math.max(1, ...summary.daily_views.map((item) => item.views));
  return (
    <div className="admin-dashboard-content">
      <div className="admin-stat-grid">
        <StatCard label="Visualizações" value={summary.page_views} />
        <StatCard label="Visitantes únicos" value={summary.unique_visitors} />
        <StatCard label="Eventos registrados" value={summary.total_events} />
        <StatCard label="Solicitações de contato" value={summary.contact_submissions} />
      </div>
      <section className="admin-panel-card">
        <h2>Visualizações por dia</h2>
        {summary.daily_views.length === 0 ? <p className="admin-muted">Sem dados no período selecionado.</p> : (
          <div className="admin-chart" aria-label="Gráfico de visualizações diárias">
            {summary.daily_views.map((day) => (
              <div className="admin-chart-column" key={day.day} title={`${day.day}: ${day.views}`}>
                <span style={{ height: `${Math.max(3, (day.views / maxViews) * 100)}%` }} />
                <small>{day.day.slice(8)}</small>
              </div>
            ))}
          </div>
        )}
      </section>
      <div className="admin-two-column">
        <TopList title="Páginas mais acessadas" items={summary.top_pages.map((item) => ({ label: item.page_path, value: item.views }))} />
        <TopList title="Serviços consultados" items={summary.top_services.map((item) => ({ label: item.service ?? "Sem identificação", value: item.views }))} />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return <article className="admin-stat-card"><span>{label}</span><strong>{value.toLocaleString("pt-BR")}</strong></article>;
}

function TopList({ title, items }: { title: string; items: Array<{ label: string; value: number }> }) {
  return (
    <section className="admin-panel-card">
      <h2>{title}</h2>
      {items.length === 0 ? <p className="admin-muted">Sem dados no período selecionado.</p> : (
        <ol className="admin-top-list">{items.map((item) => <li key={item.label}><span>{item.label}</span><b>{item.value}</b></li>)}</ol>
      )}
    </section>
  );
}

export function PagesManager() {
  const { data: pages, loading, error, reload } = useAsyncData(listAdminPages, []);
  const [editing, setEditing] = useState<PageRecord | "new" | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const activePage = pages?.find((page) => page.id === selectedId) ?? pages?.[0] ?? null;

  async function removePage(page: PageRecord) {
    if (reservedPageSlugs.includes(page.slug)) {
      window.alert("Esta página faz parte da estrutura do site e não pode ser excluída.");
      return;
    }
    if (!window.confirm(`Excluir a página “${page.name}” e suas seções?`)) return;
    try {
      await deletePage(page.id);
      if (selectedId === page.id) setSelectedId("");
      reload();
    } catch (reason) {
      window.alert(messageOf(reason));
    }
  }

  return (
    <>
      <AdminPageHeader title="Páginas e seções" description="Edite páginas, metadados e o conteúdo estruturado de cada seção.">
        <button className="button" type="button" onClick={() => setEditing("new")}>Nova página</button>
      </AdminPageHeader>
      {error && <AdminNotice error={error} />}
      <div className="admin-panel-card">
        {loading && <p>Carregando páginas...</p>}
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>Página</th><th>Endereço</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>{pages?.map((page) => (
            <tr key={page.id}>
              <td>{page.name}<small>{page.title}</small></td>
              <td>/{page.slug}</td>
              <td><span className={page.is_published ? "status-pill published" : "status-pill"}>{page.is_published ? "Publicada" : "Rascunho"}</span></td>
              <td className="admin-row-actions">
                <button type="button" onClick={() => { setSelectedId(page.id); setEditing(page); }}>Editar</button>
                <button type="button" onClick={() => { setSelectedId(page.id); setEditing(null); }}>Seções</button>
                <button type="button" className="danger-action" onClick={() => void removePage(page)}>Excluir</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
      {editing && <PageEditor page={editing === "new" ? null : editing} onCancel={() => setEditing(null)} onSaved={(id) => { setEditing(null); setSelectedId(id); reload(); }} />}
      {!editing && activePage && (
        <SectionEditor key={activePage.id} page={activePage} />
      )}
    </>
  );
}

function PageEditor({ page, onCancel, onSaved }: { page: PageRecord | null; onCancel: () => void; onSaved: (id: string) => void }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const slug = slugify(String(formData.get("slug") ?? ""));
    if (!slug) {
      setError("Informe um endereço válido para a página.");
      return;
    }
    const values = {
      slug,
      name: String(formData.get("name") ?? "").trim(),
      title: String(formData.get("title") ?? "").trim(),
      seo_description: String(formData.get("seo_description") ?? "").trim(),
      is_published: formData.get("is_published") === "on",
      sort_order: Number(formData.get("sort_order") ?? 0),
    };
    if (
      (reservedPageSlugs.includes(slug) && (!page || page.slug !== slug)) ||
      (page && reservedPageSlugs.includes(page.slug) && page.slug !== slug)
    ) {
      setError("Este endereço é reservado para uma página do sistema.");
      return;
    }
    if (page && reservedPageSlugs.includes(page.slug) && formData.get("is_published") !== "on") {
      setError("Páginas estruturais precisam permanecer publicadas.");
      return;
    }

    setSaving(true);
    try {
      const id = await savePage(values, page?.id);
      onSaved(id);
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="admin-panel-card">
      <h2>{page ? "Editar página" : "Criar página"}</h2>
      <form className="admin-form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <label>Nome interno<input name="name" defaultValue={page?.name ?? ""} required maxLength={100} /></label>
        <label>Endereço (slug)<input name="slug" defaultValue={page?.slug ?? ""} placeholder="exemplo-de-pagina" required maxLength={80} /></label>
        <label className="admin-span-two">Título da página<input name="title" defaultValue={page?.title ?? ""} required maxLength={160} /></label>
        <label className="admin-span-two">Descrição para buscadores<textarea name="seo_description" defaultValue={page?.seo_description ?? ""} maxLength={320} rows={2} /></label>
        <label>Ordem<input name="sort_order" type="number" defaultValue={page?.sort_order ?? 0} /></label>
        <label className="admin-checkbox"><input name="is_published" type="checkbox" defaultChecked={page?.is_published ?? false} /> Publicar página</label>
        {error && <div className="admin-span-two"><AdminNotice error={error} /></div>}
        <div className="admin-form-actions admin-span-two">
          <button className="button" disabled={saving}>{saving ? "Salvando..." : "Salvar página"}</button>
          <button className="admin-secondary-button" type="button" onClick={onCancel}>Cancelar</button>
        </div>
      </form>
    </section>
  );
}

function SectionEditor({ page }: { page: PageRecord }) {
  const { data: sections, loading, error, reload } = useAsyncData(
    () => listAdminSections(page.id),
    [page.id],
  );
  const [editing, setEditing] = useState<PageSectionRecord | "new" | null>(null);

  async function removeSection(section: PageSectionRecord) {
    if (!window.confirm(`Excluir a seção “${section.section_key}”?`)) return;
    try {
      await deletePageSection(section.id);
      reload();
    } catch (reason) {
      window.alert(messageOf(reason));
    }
  }

  return (
    <section className="admin-panel-card">
      <div className="admin-section-heading">
        <div><h2>Seções de “{page.name}”</h2><p>O conteúdo é armazenado como JSON e exibido como texto, sem executar código.</p></div>
        <button className="admin-secondary-button" type="button" onClick={() => setEditing("new")}>Adicionar seção</button>
      </div>
      {error && <AdminNotice error={error} />}
      {loading && <p>Carregando seções...</p>}
      <div className="admin-section-list">
        {sections?.map((section) => (
          <article className="admin-section-item" key={section.id}>
            <div><strong>{section.section_key}</strong><span>{section.component_type} · {section.is_visible ? "Visível" : "Oculta"}</span></div>
            <div className="admin-row-actions">
              <button type="button" onClick={() => setEditing(section)}>Editar</button>
              <button type="button" className="danger-action" onClick={() => void removeSection(section)}>Excluir</button>
            </div>
          </article>
        ))}
        {!loading && sections?.length === 0 && <p className="admin-muted">Esta página ainda não tem seções.</p>}
      </div>
      {editing && <SectionForm page={page} section={editing === "new" ? null : editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </section>
  );
}

function SectionForm({ page, section, onCancel, onSaved }: { page: PageRecord; section: PageSectionRecord | null; onCancel: () => void; onSaved: () => void }) {
  const initialSectionKey = section?.section_key ?? sectionPresets(page.slug)[0]?.key ?? "";
  const initialComponentType = section?.component_type
    ?? sectionPresets(page.slug).find((preset) => preset.key === initialSectionKey)?.type
    ?? "text";
  const [sectionKey, setSectionKey] = useState(initialSectionKey);
  const [componentType, setComponentType] = useState<PageSectionRecord["component_type"]>(initialComponentType);
  const [content, setContent] = useState<Record<string, Json>>(() => {
    const parsed: unknown = section?.content ?? {};
    return jsonObject(parsed) ? parsed : {};
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fields = sectionFields(page.slug, sectionKey);
  const imageUrl = typeof content.image_url === "string" ? content.image_url : "";

  function updateValue(key: string, value: Json) {
    setContent((current) => ({ ...current, [key]: value }));
  }

  function updateSectionImage(url: string) {
    updateValue("image_url", url);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const key = slugify(sectionKey);
    if (!key) {
      setError("Informe uma chave de seção válida.");
      return;
    }
    for (const [fieldKey, fieldValue] of Object.entries(content)) {
      if (fieldKey.endsWith("_href") && typeof fieldValue === "string" && fieldValue && !isSafeAdminHref(fieldValue)) {
        setError(`O link em “${fieldKey}” deve ser um caminho interno ou endereço HTTPS.`);
        return;
      }
    }
    if (typeof content.image_url === "string" && content.image_url && !isSafeAdminHref(content.image_url)) {
      setError("A imagem precisa usar um caminho interno ou endereço HTTPS.");
      return;
    }
    if (content.items !== undefined && (!Array.isArray(content.items) || content.items.some((item) => typeof item !== "string"))) {
      setError("Revise os itens da faixa rotativa.");
      return;
    }
    setSaving(true);
    try {
      await savePageSection({
        page_id: page.id,
        section_key: key,
        component_type: componentType,
        content,
        sort_order: Number(formData.get("sort_order") ?? 0),
        is_visible: formData.get("is_visible") === "on",
      }, section?.id);
      onSaved();
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-form-grid admin-inline-editor" onSubmit={(event) => void handleSubmit(event)}>
      <label>Seção<select value={sectionKey} onChange={(event) => {
        const nextKey = event.target.value;
        setSectionKey(nextKey);
        const preset = sectionPresets(page.slug).find((item) => item.key === nextKey);
        if (preset) setComponentType(preset.type);
      }} disabled={Boolean(section)}>
        {sectionKey && !sectionPresets(page.slug).some((item) => item.key === sectionKey) && <option value={sectionKey}>{sectionKey}</option>}
        {sectionPresets(page.slug).map((preset) => <option key={preset.key} value={preset.key}>{preset.label}</option>)}
      </select></label>
      <label>Tipo de seção<select value={componentType} onChange={(event) => {
        const nextType = parseSectionType(event.target.value);
        if (nextType) setComponentType(nextType);
      }}>
        <option value="hero">Hero</option><option value="text">Texto</option><option value="service_grid">Grade de serviços</option><option value="faq">FAQ</option><option value="testimonials">Depoimentos</option><option value="cta">CTA</option>
      </select></label>
      <label>Ordem<input name="sort_order" type="number" defaultValue={section?.sort_order ?? 0} /></label>
      <label className="admin-checkbox"><input name="is_visible" type="checkbox" defaultChecked={section?.is_visible ?? true} /> Visível</label>
      {fields.map((field) => field.key === "image_url" ? (
        <div className="admin-span-two" key={field.key}>
          <label>{field.label}</label>
          <ImageUploader folder="pages" value={imageUrl} onUploaded={updateSectionImage} />
          <label className="admin-section-alt">Texto alternativo<input value={typeof content.image_alt === "string" ? content.image_alt : ""} onChange={(event) => updateValue("image_alt", event.target.value)} maxLength={300} /></label>
        </div>
      ) : field.key === "items" ? (
        <TickerItemsEditor
          key={field.key}
          items={Array.isArray(content.items) ? content.items.filter((item): item is string => typeof item === "string") : []}
          onChange={(items) => updateValue("items", items)}
        />
      ) : (
        <label className={field.multiline ? "admin-span-two" : ""} key={field.key}>
          {field.label}
          {field.multiline
          ? <textarea value={sectionText(content, field.key)} onChange={(event) => updateValue(field.key, event.target.value)} rows={3} maxLength={field.maxLength ?? 2000} />
          : <input value={sectionText(content, field.key)} onChange={(event) => updateValue(field.key, event.target.value)} maxLength={field.maxLength ?? 300} />}
        </label>
      ))}
      <details className="admin-span-two">
        <summary>Editar conteúdo avançado em JSON</summary>
        <pre className="admin-json-preview">{JSON.stringify(content, null, 2)}</pre>
      </details>
      {error && <div className="admin-span-two"><AdminNotice error={error} /></div>}
      <div className="admin-form-actions admin-span-two"><button className="button" disabled={saving}>{saving ? "Salvando..." : "Salvar seção"}</button><button type="button" className="admin-secondary-button" onClick={onCancel}>Cancelar</button></div>
    </form>
  );
}

function parseSectionType(value: string): PageSectionRecord["component_type"] | null {
  switch (value) {
    case "hero":
    case "text":
    case "service_grid":
    case "faq":
    case "testimonials":
    case "cta":
      return value;
    default:
      return null;
  }
}

function sectionText(content: Record<string, Json>, key: string) {
  const value = content[key];
  return typeof value === "string" ? value : "";
}

type SectionField = { key: string; label: string; multiline?: boolean; maxLength?: number };
type SectionPreset = { key: string; label: string; type: PageSectionRecord["component_type"] };

function sectionPresets(slug: string): SectionPreset[] {
  if (slug === "inicio") return [
    { key: "hero", label: "Hero principal", type: "hero" },
    { key: "ticker", label: "Faixa rotativa", type: "text" },
    { key: "about", label: "Apresentação", type: "text" },
    { key: "services", label: "Serviços", type: "service_grid" },
    { key: "testimonials", label: "Depoimentos", type: "testimonials" },
    { key: "faq", label: "Perguntas frequentes", type: "faq" },
    { key: "final-cta", label: "Chamada final", type: "cta" },
  ];
  const label = slug === "sobre" ? "Apresentação da barbearia"
    : slug === "servicos" ? "Apresentação dos serviços"
      : slug === "faq" ? "Apresentação das dúvidas"
        : slug === "contato" ? "Apresentação do agendamento"
          : slug === "loja" ? "Apresentação da loja"
            : slug === "meushorarios" ? "Apresentação de meus horários"
              : "Seção de conteúdo";
  return [{ key: "intro", label, type: "text" }];
}

function sectionFields(pageSlug: string, key: string): SectionField[] {
  if (pageSlug === "inicio" && key === "hero") return [
    { key: "eyebrow", label: "Texto superior" }, { key: "title", label: "Título", multiline: true },
    { key: "body", label: "Descrição", multiline: true }, { key: "image_url", label: "Imagem de fundo" },
    { key: "cta_label", label: "Texto do botão principal" }, { key: "cta_href", label: "Destino do botão principal" },
    { key: "secondary_cta_label", label: "Texto do botão secundário" }, { key: "secondary_cta_href", label: "Destino do botão secundário" },
    { key: "note", label: "Nota do hero" }, { key: "stamp_first_line", label: "Primeira linha do selo" },
    { key: "stamp_second_line", label: "Segunda linha do selo" }, { key: "scroll_label", label: "Texto do indicador de rolagem" },
  ];
  if (pageSlug === "inicio" && key === "ticker") return [
    { key: "aria_label", label: "Descrição acessível da faixa" }, { key: "items", label: "Itens da faixa" },
  ];
  if (pageSlug === "inicio" && key === "about") return [
    { key: "eyebrow", label: "Texto superior" }, { key: "title", label: "Título", multiline: true },
    { key: "body", label: "Descrição", multiline: true }, { key: "image_url", label: "Imagem" },
    { key: "image_caption", label: "Legenda da imagem" }, { key: "cta_label", label: "Texto do link" },
    { key: "cta_href", label: "Destino do link" },
  ];
  if (pageSlug === "inicio" && key === "services") return [
    { key: "eyebrow", label: "Texto superior" }, { key: "title", label: "Título" },
    { key: "body", label: "Descrição", multiline: true }, { key: "cta_label", label: "Texto do link" },
    { key: "cta_href", label: "Destino do link" }, { key: "detail_label", label: "Texto do link em cada serviço" },
    { key: "empty_label", label: "Mensagem sem serviços" },
  ];
  if (pageSlug === "inicio" && key === "testimonials") return [
    { key: "eyebrow", label: "Texto superior" }, { key: "title", label: "Título" },
  ];
  if (pageSlug === "inicio" && key === "faq") return [
    { key: "eyebrow", label: "Texto superior" }, { key: "title", label: "Título" },
    { key: "cta_label", label: "Texto do link" }, { key: "cta_href", label: "Destino do link" },
  ];
  if (pageSlug === "inicio" && key === "final-cta") return [
    { key: "eyebrow", label: "Texto superior" }, { key: "title", label: "Título" },
    { key: "body", label: "Descrição", multiline: true }, { key: "button_label", label: "Texto do botão" },
    { key: "button_href", label: "Destino do botão" },
  ];
  if (pageSlug === "servicos") return [
    { key: "eyebrow", label: "Texto superior" }, { key: "title", label: "Título" },
    { key: "body", label: "Descrição", multiline: true }, { key: "empty_label", label: "Mensagem sem serviços" },
    { key: "details_label", label: "Texto do link de detalhes" }, { key: "booking_label", label: "Texto do link de agendamento" },
    { key: "detail_eyebrow", label: "Texto superior do detalhe do serviço" },
    { key: "detail_heading", label: "Título do detalhe (use {servico} para inserir o nome)", multiline: true },
    { key: "detail_cta_label", label: "Texto do botão de agendamento no detalhe" },
  ];
  if (pageSlug === "sobre") return [
    { key: "eyebrow", label: "Texto do banner" }, { key: "title", label: "Título do banner" },
    { key: "body", label: "Descrição do banner", multiline: true }, { key: "section_eyebrow", label: "Texto superior da seção" },
    { key: "section_title", label: "Título da seção" }, { key: "paragraph_one", label: "Primeiro parágrafo", multiline: true },
    { key: "paragraph_two", label: "Segundo parágrafo", multiline: true }, { key: "image_url", label: "Imagem" },
    { key: "cta_label", label: "Texto do botão" }, { key: "cta_href", label: "Destino do botão" },
  ];
  if (pageSlug === "faq") return [
    { key: "eyebrow", label: "Texto do banner" }, { key: "title", label: "Título do banner" },
    { key: "body", label: "Descrição do banner", multiline: true }, { key: "form_eyebrow", label: "Texto superior do formulário" },
    { key: "form_title", label: "Título do formulário" }, { key: "form_body", label: "Descrição do formulário", multiline: true },
    { key: "name_label", label: "Rótulo do nome" }, { key: "name_placeholder", label: "Exemplo para o nome" },
    { key: "phone_label", label: "Rótulo do telefone" }, { key: "phone_placeholder", label: "Exemplo para o telefone" },
    { key: "message_label", label: "Rótulo da pergunta" }, { key: "message_placeholder", label: "Exemplo para a pergunta" },
    { key: "submit_label", label: "Texto do botão de envio" },
  ];
  if (pageSlug === "contato") return [
    { key: "eyebrow", label: "Texto do banner" }, { key: "title", label: "Título do banner" },
    { key: "body", label: "Descrição do banner", multiline: true }, { key: "details_eyebrow", label: "Texto superior do bloco" },
    { key: "details_title", label: "Título do bloco de contato" }, { key: "details_body", label: "Descrição do bloco", multiline: true },
    { key: "booking_intro", label: "Introdução do formulário" }, { key: "booking_button", label: "Texto do botão de reserva" },
    { key: "whatsapp_label", label: "Texto do link de WhatsApp" }, { key: "privacy_note", label: "Aviso de confirmação" },
    { key: "name_label", label: "Rótulo do nome" }, { key: "name_placeholder", label: "Exemplo para o nome" },
    { key: "phone_label", label: "Rótulo do telefone" }, { key: "phone_placeholder", label: "Exemplo para o telefone" },
    { key: "service_label", label: "Rótulo do serviço" }, { key: "service_placeholder", label: "Opção inicial do serviço" },
    { key: "date_label", label: "Rótulo da data" }, { key: "time_label", label: "Rótulo do horário" },
    { key: "note_label", label: "Rótulo da observação" }, { key: "optional_label", label: "Texto de campo opcional" },
    { key: "note_placeholder", label: "Exemplo para a observação" },
  ];
  if (pageSlug === "loja") return [
    { key: "eyebrow", label: "Texto do banner" }, { key: "title", label: "Título do banner" },
    { key: "body", label: "Descrição do banner", multiline: true }, { key: "section_eyebrow", label: "Texto superior do catálogo" },
    { key: "section_title", label: "Título do catálogo" }, { key: "section_body", label: "Descrição do catálogo", multiline: true },
    { key: "empty_eyebrow", label: "Texto superior sem produtos" }, { key: "empty_title", label: "Título sem produtos" },
    { key: "empty_body", label: "Descrição sem produtos", multiline: true },
  ];
  if (pageSlug === "meushorarios") return [
    { key: "eyebrow", label: "Texto do banner" }, { key: "title", label: "Título do banner" },
    { key: "body", label: "Descrição do banner", multiline: true }, { key: "form_eyebrow", label: "Texto superior do formulário" },
    { key: "form_title", label: "Título do formulário" }, { key: "form_body", label: "Descrição do formulário", multiline: true },
    { key: "phone_label", label: "Rótulo do telefone" }, { key: "phone_placeholder", label: "Exemplo para o telefone" },
    { key: "submit_label", label: "Texto do botão de busca" }, { key: "security_note", label: "Aviso sobre privacidade", multiline: true },
    { key: "results_found_label", label: "Título quando há resultados" },
    { key: "results_empty_label", label: "Título quando não há resultados" },
    { key: "empty_message", label: "Mensagem sem horários", multiline: true },
    { key: "booking_cta_label", label: "Texto para novo agendamento" },
  ];
  return [
    { key: "eyebrow", label: "Texto superior" }, { key: "title", label: "Título" },
    { key: "body", label: "Descrição", multiline: true }, { key: "image_url", label: "Imagem" },
    { key: "cta_label", label: "Texto do botão" }, { key: "cta_href", label: "Destino do botão" },
  ];
}

function TickerItemsEditor({ items, onChange }: { items: string[]; onChange: (items: string[]) => void }) {
  return (
    <fieldset className="admin-span-two admin-ticker-items">
      <legend>Itens da faixa rotativa</legend>
      {items.map((item, index) => (
        <div className="admin-ticker-row" key={`ticker-${index}`}>
          <label>Texto {index + 1}<input value={item} maxLength={100} onChange={(event) => onChange(items.map((value, itemIndex) => itemIndex === index ? event.target.value : value))} /></label>
          <div className="admin-row-actions">
            <button type="button" disabled={index === 0} onClick={() => {
              const next = [...items];
              [next[index - 1], next[index]] = [next[index], next[index - 1]];
              onChange(next);
            }}>Subir</button>
            <button type="button" disabled={index === items.length - 1} onClick={() => {
              const next = [...items];
              [next[index + 1], next[index]] = [next[index], next[index + 1]];
              onChange(next);
            }}>Descer</button>
            <button type="button" className="danger-action" onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}>Remover</button>
          </div>
        </div>
      ))}
      <button type="button" className="admin-secondary-button" onClick={() => onChange([...items, ""])}>Adicionar item</button>
    </fieldset>
  );
}

export function ServicesManager() {
  const { data: services, loading, error, reload } = useAsyncData(listAdminServices, []);
  const [editing, setEditing] = useState<ServiceRecord | "new" | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [actionError, setActionError] = useState("");

  function startEdit(service: ServiceRecord | null) {
    setActionError("");
    setEditing(service ?? "new");
    setImageUrl(service?.image_url ?? "");
  }

  async function remove(service: ServiceRecord) {
    if (!window.confirm(`Excluir o serviço “${service.name}”?`)) return;
    try {
      await deleteService(service.id);
      reload();
    } catch (reason) {
      setActionError(messageOf(reason));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const priceValue = String(data.get("price") ?? "");
    const durationValue = String(data.get("duration") ?? "");
    const service = editing && editing !== "new" ? editing : null;
    try {
      await saveService({
        slug: slugify(String(data.get("slug") || name)),
        name,
        short_description: String(data.get("short_description") ?? "").trim(),
        body: String(data.get("body") ?? "").trim(),
        image_url: imageUrl || null,
        price: priceValue ? Number(priceValue) : null,
        duration_minutes: durationValue ? Number(durationValue) : null,
        is_published: data.get("is_published") === "on",
        sort_order: Number(data.get("sort_order") ?? 0),
      }, service?.id);
      setEditing(null);
      reload();
    } catch (reason) {
      setActionError(messageOf(reason));
    }
  }

  return (
    <>
      <AdminPageHeader title="Serviços" description="Cadastre os serviços, valores, duração e imagens exibidos no site.">
        <button className="button" type="button" onClick={() => startEdit(null)}>Adicionar serviço</button>
      </AdminPageHeader>
      {(error || actionError) && <AdminNotice error={actionError || error} />}
      <div className="admin-panel-card">
        {loading && <p>Carregando serviços...</p>}
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>Serviço</th><th>Preço</th><th>Duração</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>{services?.map((service) => (
            <tr key={service.id}>
              <td>{service.name}<small>/{service.slug}</small></td>
              <td>{service.price === null ? "—" : `R$ ${service.price.toFixed(2).replace(".", ",")}`}</td>
              <td>{service.duration_minutes ? `${service.duration_minutes} min` : "—"}</td>
              <td><span className={service.is_published ? "status-pill published" : "status-pill"}>{service.is_published ? "Publicado" : "Rascunho"}</span></td>
              <td className="admin-row-actions"><button type="button" onClick={() => startEdit(service)}>Editar</button><button type="button" className="danger-action" onClick={() => void remove(service)}>Excluir</button></td>
            </tr>
          ))}</tbody>
        </table></div>
        {!loading && services?.length === 0 && <p className="admin-muted">Nenhum serviço cadastrado.</p>}
      </div>
      {editing && (
        <section className="admin-panel-card">
          <h2>{editing === "new" ? "Novo serviço" : `Editar ${editing.name}`}</h2>
          <form className="admin-form-grid" onSubmit={(event) => void handleSubmit(event)}>
            <label>Nome<input name="name" defaultValue={editing === "new" ? "" : editing.name} required maxLength={100} /></label>
            <label>Slug<input name="slug" defaultValue={editing === "new" ? "" : editing.slug} placeholder="gerado pelo nome" maxLength={100} /></label>
            <label className="admin-span-two">Descrição curta<textarea name="short_description" defaultValue={editing === "new" ? "" : editing.short_description} rows={2} required maxLength={300} /></label>
            <label className="admin-span-two">Descrição completa<textarea name="body" defaultValue={editing === "new" ? "" : editing.body} rows={4} maxLength={4000} /></label>
            <label>Preço (R$)<input name="price" type="number" min="0" step="0.01" defaultValue={editing === "new" ? "" : editing.price ?? ""} /></label>
            <label>Duração (min)<input name="duration" type="number" min="1" step="1" defaultValue={editing === "new" ? "" : editing.duration_minutes ?? ""} /></label>
            <label>Ordem<input name="sort_order" type="number" defaultValue={editing === "new" ? (services?.length ?? 0) : editing.sort_order} /></label>
            <label className="admin-checkbox"><input name="is_published" type="checkbox" defaultChecked={editing === "new" ? false : editing.is_published} /> Publicar serviço</label>
            <div className="admin-span-two"><label>Imagem</label><ImageUploader folder="services" value={imageUrl} onUploaded={setImageUrl} /></div>
            {actionError && <div className="admin-span-two"><AdminNotice error={actionError} /></div>}
            <div className="admin-form-actions admin-span-two"><button className="button">Salvar serviço</button><button type="button" className="admin-secondary-button" onClick={() => setEditing(null)}>Cancelar</button></div>
          </form>
        </section>
      )}
    </>
  );
}

export function StoreProductsManager() {
  const { data: products, loading, error, reload } = useAsyncData(listAdminStoreProducts, []);
  const [editing, setEditing] = useState<StoreProductRecord | "new" | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  function startEdit(product: StoreProductRecord | null) {
    setActionError("");
    setEditing(product ?? "new");
    setImageUrl(product?.image_url ?? "");
  }

  async function remove(product: StoreProductRecord) {
    if (!window.confirm(`Excluir o produto “${product.title}”?`)) return;
    setActionError("");
    try {
      await deleteStoreProduct(product.id);
      reload();
    } catch (reason) {
      setActionError(messageOf(reason));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    if (!imageUrl) {
      setActionError("Envie uma imagem para o produto antes de salvar.");
      return;
    }

    const data = new FormData(event.currentTarget);
    const product = editing && editing !== "new" ? editing : null;
    setSaving(true);
    try {
      await saveStoreProduct({
        image_url: imageUrl,
        title: String(data.get("title") ?? "").trim(),
        description: String(data.get("description") ?? "").trim(),
        price: Number(data.get("price")),
        stock_quantity: Number(data.get("stock_quantity")),
        is_available: data.get("is_available") === "on",
      }, product?.id);
      setEditing(null);
      reload();
    } catch (reason) {
      setActionError(messageOf(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AdminPageHeader title="Loja" description="Cadastre produtos, acompanhe o estoque e controle o que aparece como disponível no catálogo.">
        <button className="button" type="button" onClick={() => startEdit(null)}>Adicionar produto</button>
      </AdminPageHeader>
      {error && <AdminNotice error={error} />}
      {actionError && !editing && <AdminNotice error={actionError} />}
      <section className="store-admin-grid" aria-label="Produtos cadastrados">
        {loading && <p className="admin-muted">Carregando produtos...</p>}
        {!loading && products?.length === 0 && (
          <div className="admin-panel-card store-admin-empty">
            <PackageOpen size={24} aria-hidden="true" />
            <strong>Nenhum produto cadastrado</strong>
            <p>Adicione o primeiro produto para começar a montar o catálogo da loja.</p>
          </div>
        )}
        {products?.map((product) => (
          <article className="store-admin-card" key={product.id}>
            <img src={product.image_url} alt="" />
            <div className="store-admin-card-content">
              <div className="store-admin-card-heading">
                <h2>{product.title}</h2>
                <span className={product.is_available && product.stock_quantity > 0 ? "status-pill published" : "status-pill"}>
                  {product.is_available && product.stock_quantity > 0 ? "Disponível" : "Indisponível"}
                </span>
              </div>
              <p>{product.description}</p>
              <div className="store-admin-card-meta">
                <strong>{product.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong>
                <span>{product.stock_quantity} em estoque</span>
              </div>
              <div className="admin-row-actions">
                <button type="button" onClick={() => startEdit(product)}>Editar</button>
                <button type="button" className="danger-action" onClick={() => void remove(product)}>Excluir</button>
              </div>
            </div>
          </article>
        ))}
      </section>
      {editing && (
        <section className="admin-panel-card">
          <h2>{editing === "new" ? "Adicionar produto" : `Editar ${editing.title}`}</h2>
          <form className="admin-form-grid" onSubmit={(event) => void handleSubmit(event)}>
            <label>Nome do produto<input name="title" defaultValue={editing === "new" ? "" : editing.title} required maxLength={120} /></label>
            <label>Preço (R$)<input name="price" type="number" min="0" step="0.01" defaultValue={editing === "new" ? "" : editing.price} required /></label>
            <label className="admin-span-two">Descrição<textarea name="description" defaultValue={editing === "new" ? "" : editing.description} rows={4} required maxLength={2000} /></label>
            <label>Quantidade em estoque<input name="stock_quantity" type="number" min="0" step="1" defaultValue={editing === "new" ? 0 : editing.stock_quantity} required /></label>
            <label className="admin-checkbox"><input name="is_available" type="checkbox" defaultChecked={editing === "new" ? true : editing.is_available} /> Produto disponível</label>
            <div className="admin-span-two">
              <label>Imagem do produto</label>
              <ImageUploader folder="loja" value={imageUrl} onUploaded={setImageUrl} />
            </div>
            {actionError && <div className="admin-span-two"><AdminNotice error={actionError} /></div>}
            <div className="admin-form-actions admin-span-two">
              <button className="button" type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar produto"}</button>
              <button type="button" className="admin-secondary-button" onClick={() => setEditing(null)}>Cancelar</button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}

export function FaqManager() {
  const { data: faqs, loading, error, reload } = useAsyncData(listAdminFaqs, []);
  const [editing, setEditing] = useState<FaqRecord | "new" | null>(null);
  const [actionError, setActionError] = useState("");

  async function remove(faq: FaqRecord) {
    if (!window.confirm("Excluir esta pergunta?")) return;
    try { await deleteFaq(faq.id); reload(); } catch (reason) { setActionError(messageOf(reason)); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const faq = editing && editing !== "new" ? editing : null;
    try {
      await saveFaq({
        question: String(data.get("question") ?? "").trim(),
        answer: String(data.get("answer") ?? "").trim(),
        category: String(data.get("category") ?? "Geral").trim(),
        sort_order: Number(data.get("sort_order") ?? 0),
        is_published: data.get("is_published") === "on",
      }, faq?.id);
      setEditing(null); setActionError(""); reload();
    } catch (reason) { setActionError(messageOf(reason)); }
  }

  return (
    <>
      <AdminPageHeader title="Perguntas frequentes" description="Mantenha respostas úteis e atualizadas para seus clientes.">
        <button className="button" type="button" onClick={() => setEditing("new")}>Adicionar pergunta</button>
      </AdminPageHeader>
      {(error || actionError) && <AdminNotice error={actionError || error} />}
      <div className="admin-panel-card admin-record-list">{loading && <p>Carregando...</p>}
        {faqs?.map((faq) => <article key={faq.id}><div><strong>{faq.question}</strong><p>{faq.answer}</p><small>{faq.category} · {faq.is_published ? "Publicada" : "Rascunho"}</small></div><div className="admin-row-actions"><button type="button" onClick={() => { setActionError(""); setEditing(faq); }}>Editar</button><button type="button" className="danger-action" onClick={() => void remove(faq)}>Excluir</button></div></article>)}
      </div>
      {editing && <section className="admin-panel-card"><h2>{editing === "new" ? "Adicionar pergunta" : "Editar pergunta"}</h2>
        <form className="admin-form-grid" onSubmit={(event) => void handleSubmit(event)}>
          <label className="admin-span-two">Pergunta<input name="question" defaultValue={editing === "new" ? "" : editing.question} required maxLength={500} /></label>
          <label className="admin-span-two">Resposta<textarea name="answer" defaultValue={editing === "new" ? "" : editing.answer} rows={5} required maxLength={4000} /></label>
          <label>Categoria<input name="category" defaultValue={editing === "new" ? "Geral" : editing.category} required maxLength={100} /></label>
          <label>Ordem<input name="sort_order" type="number" defaultValue={editing === "new" ? (faqs?.length ?? 0) : editing.sort_order} /></label>
          <label className="admin-checkbox"><input name="is_published" type="checkbox" defaultChecked={editing === "new" ? false : editing.is_published} /> Publicar</label>
          {actionError && <div className="admin-span-two"><AdminNotice error={actionError} /></div>}
          <div className="admin-form-actions admin-span-two"><button className="button">Salvar pergunta</button><button type="button" className="admin-secondary-button" onClick={() => setEditing(null)}>Cancelar</button></div>
        </form>
      </section>}
    </>
  );
}

export function TestimonialsManager() {
  const { data: testimonials, loading, error, reload } = useAsyncData(listAdminTestimonials, []);
  const [editing, setEditing] = useState<TestimonialRecord | "new" | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [actionError, setActionError] = useState("");

  async function remove(item: TestimonialRecord) {
    if (!window.confirm(`Excluir o depoimento de ${item.client_name}?`)) return;
    try { await deleteTestimonial(item.id); reload(); } catch (reason) { setActionError(messageOf(reason)); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const current = editing && editing !== "new" ? editing : null;
    try {
      await saveTestimonial({
        client_name: String(data.get("client_name") ?? "").trim(),
        quote: String(data.get("quote") ?? "").trim(),
        rating: Number(data.get("rating") ?? 5),
        image_url: imageUrl || null,
        is_published: data.get("is_published") === "on",
        sort_order: Number(data.get("sort_order") ?? 0),
      }, current?.id);
      setEditing(null); setActionError(""); reload();
    } catch (reason) { setActionError(messageOf(reason)); }
  }

  return (
    <>
      <AdminPageHeader title="Depoimentos" description="Publique apenas avaliações reais com autorização dos clientes.">
        <button className="button" type="button" onClick={() => { setEditing("new"); setImageUrl(""); }}>Adicionar depoimento</button>
      </AdminPageHeader>
      {(error || actionError) && <AdminNotice error={actionError || error} />}
      <div className="admin-panel-card admin-record-list">{loading && <p>Carregando...</p>}
        {testimonials?.map((item) => <article key={item.id}><div><strong>{item.client_name} · {"★".repeat(item.rating)}</strong><p>{item.quote}</p><small>{item.is_published ? "Publicado" : "Rascunho"}</small></div><div className="admin-row-actions"><button type="button" onClick={() => { setEditing(item); setImageUrl(item.image_url ?? ""); }}>Editar</button><button type="button" className="danger-action" onClick={() => void remove(item)}>Excluir</button></div></article>)}
        {!loading && testimonials?.length === 0 && <p className="admin-muted">Nenhum depoimento cadastrado.</p>}
      </div>
      {editing && <section className="admin-panel-card"><h2>{editing === "new" ? "Novo depoimento" : "Editar depoimento"}</h2>
        <form className="admin-form-grid" onSubmit={(event) => void handleSubmit(event)}>
          <label>Nome do cliente<input name="client_name" defaultValue={editing === "new" ? "" : editing.client_name} required maxLength={100} /></label>
          <label>Avaliação<select name="rating" defaultValue={editing === "new" ? 5 : editing.rating}>{[5, 4, 3, 2, 1].map((rating) => <option value={rating} key={rating}>{rating} estrelas</option>)}</select></label>
          <label className="admin-span-two">Depoimento<textarea name="quote" defaultValue={editing === "new" ? "" : editing.quote} rows={4} required maxLength={1500} /></label>
          <label>Ordem<input name="sort_order" type="number" defaultValue={editing === "new" ? (testimonials?.length ?? 0) : editing.sort_order} /></label>
          <label className="admin-checkbox"><input name="is_published" type="checkbox" defaultChecked={editing === "new" ? false : editing.is_published} /> Publicar</label>
          <div className="admin-span-two"><label>Foto (opcional)</label><ImageUploader folder="testimonials" value={imageUrl} onUploaded={setImageUrl} /></div>
          {actionError && <div className="admin-span-two"><AdminNotice error={actionError} /></div>}
          <div className="admin-form-actions admin-span-two"><button className="button">Salvar depoimento</button><button type="button" className="admin-secondary-button" onClick={() => setEditing(null)}>Cancelar</button></div>
        </form>
      </section>}
    </>
  );
}

export function MessagesManager() {
  const { data: bookings, loading: bookingsLoading, error: bookingsError, reload: reloadBookings } =
    useAsyncData(listBookings, []);
  const [actionError, setActionError] = useState("");

  async function changeBookingStatus(booking: BookingRecord, status: BookingStatus) {
    try {
      await updateBookingStatus(booking.id, status);
      reloadBookings();
    } catch (reason) {
      setActionError(messageOf(reason));
    }
  }

  async function removeBooking(booking: BookingRecord) {
    if (!window.confirm(`Excluir o agendamento de ${booking.name}?`)) return;
    try {
      await deleteBooking(booking.id);
      reloadBookings();
    } catch (reason) {
      setActionError(messageOf(reason));
    }
  }

  return (
    <>
      <AdminPageHeader title="Agendamentos" description="Acompanhe os horários reservados pelos clientes." descriptionClassName="booking-page-description" />
      {bookingsError || actionError
        ? <AdminNotice error={actionError || bookingsError || ""} />
        : null}
        <div className="admin-panel-card admin-table-wrap">
          {bookingsLoading && <p>Carregando horários reservados...</p>}
          <table className="admin-table booking-admin-table">
            <thead><tr><th>Cliente</th><th>Telefone</th><th>Serviço</th><th>Observações</th><th>Data</th><th>Hora</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>{bookings?.map((booking) => {
              const date = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short" }).format(new Date(booking.starts_at));
              const time = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date(booking.starts_at));
              return <tr key={booking.id}>
                <td>{booking.name}</td>
                <td>{booking.phone}</td><td>{booking.service_name}</td>
                <td className="booking-note">{booking.note || "-"}</td>
                <td>{date}</td><td>{time}</td>
                <td>
                  <select
                    className={`booking-status-select booking-status-${booking.status}`}
                    aria-label={`Status do agendamento de ${booking.name}`}
                    value={booking.status}
                    onChange={(event) => void changeBookingStatus(booking, event.target.value as BookingStatus)}
                  >
                    <option value="pending">Pendente</option>
                    <option value="confirmed">Confirmado</option>
                    <option value="cancelled">Cancelado</option>
                  </select>
                </td>
                <td className="booking-admin-actions">
                  <button type="button" className="danger-action" onClick={() => void removeBooking(booking)}>Delete</button>
                </td>
              </tr>;
            })}</tbody>
          </table>
          {!bookingsLoading && bookings?.length === 0 && <p className="admin-muted">Nenhum horário reservado.</p>}
        </div>
    </>
  );
}

export function SettingsManager() {
  const { settings, refresh, loading, error: settingsError } = useSiteSettings();
  const [form, setForm] = useState(settings);
  const [imageUrl, setImageUrl] = useState(settings.logo_url ?? "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
    setImageUrl(settings.logo_url ?? "");
  }, [settings]);

  function update<K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateGlobal<K extends keyof SiteGlobalContent>(key: K, value: SiteGlobalContent[K]) {
    setForm((current) => ({
      ...current,
      global_content: { ...current.global_content, [key]: value },
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const instagramUrl = form.instagram_url?.trim() || null;
      if (instagramUrl) {
        const parsedInstagramUrl = new URL(instagramUrl);
        if (parsedInstagramUrl.protocol !== "https:") {
          throw new Error("O endereço do Instagram precisa usar HTTPS.");
        }
      }
      const links = [
        ...form.global_content.header_navigation,
        ...form.global_content.mobile_navigation,
        ...form.global_content.footer_navigation,
        ...form.global_content.legal_navigation,
        { label: form.global_content.footer_booking_label, href: form.global_content.footer_booking_href },
      ];
      for (const link of links) {
        if (!link.label.trim() || !isSafeAdminHref(link.href)) {
          throw new Error("Revise os links do cabeçalho, rodapé e links legais. Use um caminho interno ou endereço HTTPS válido.");
        }
      }
      if (form.global_content.footer_credit_url && !isSafeAdminHref(form.global_content.footer_credit_url)) {
        throw new Error("O endereço do crédito do rodapé deve ser um caminho interno ou URL HTTPS.");
      }
      const timeMinutes = (value: string) => {
        const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
        return match ? Number(match[1]) * 60 + Number(match[2]) : null;
      };
      const openingMinutes = timeMinutes(form.global_content.booking_opening_time);
      const closingMinutes = timeMinutes(form.global_content.booking_closing_time);
      if (
        openingMinutes === null ||
        closingMinutes === null ||
        openingMinutes >= closingMinutes ||
        openingMinutes % 30 !== 0 ||
        closingMinutes % 30 !== 0 ||
        !form.global_content.booking_working_days.length ||
        form.global_content.booking_working_days.some((day) => !Number.isInteger(day) || day < 1 || day > 7)
      ) {
        throw new Error("Informe horários válidos em intervalos de 30 minutos e selecione ao menos um dia de atendimento.");
      }
      await updateSiteSettings({
        business_name: form.business_name.trim(),
        logo_url: imageUrl || null,
        primary_color: form.primary_color,
        secondary_color: form.secondary_color,
        background_color: form.background_color,
        text_color: form.text_color,
        heading_font: form.heading_font,
        body_font: form.body_font,
        title_scale: form.title_scale,
        description_scale: form.description_scale,
        contact_email: form.contact_email?.trim() || null,
        contact_phone: form.contact_phone?.trim() || null,
        whatsapp_number: form.whatsapp_number?.trim() || null,
        address: form.address?.trim() || null,
        instagram_url: instagramUrl,
        global_content: form.global_content,
      });
      await refresh();
      setSuccess("Configurações atualizadas.");
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AdminPageHeader title="Configurações do site" description="Atualize identidade, contatos e aparência global." />
      <section className="admin-panel-card">
        {loading && <p>Carregando configurações...</p>}
        <form className="admin-form-grid" onSubmit={(event) => void handleSubmit(event)}>
          <label className="admin-span-two">Nome da empresa<input value={form.business_name} onChange={(event) => update("business_name", event.target.value)} required maxLength={120} /></label>
          <div className="admin-span-two"><label>Logotipo</label><ImageUploader folder="settings" value={imageUrl} onUploaded={setImageUrl} /></div>
          <label>E-mail de contato<input type="email" value={form.contact_email ?? ""} onChange={(event) => update("contact_email", event.target.value)} maxLength={254} /></label>
          <label>Telefone<input type="tel" value={form.contact_phone ?? ""} onChange={(event) => update("contact_phone", event.target.value)} maxLength={40} /></label>
          <label>WhatsApp com DDI<input type="tel" value={form.whatsapp_number ?? ""} onChange={(event) => update("whatsapp_number", event.target.value)} placeholder="5511999999999" maxLength={20} /></label>
          <label>Instagram (URL)<input type="url" value={form.instagram_url ?? ""} onChange={(event) => update("instagram_url", event.target.value)} placeholder="https://instagram.com/..." maxLength={300} /></label>
          <label className="admin-span-two">Endereço<input value={form.address ?? ""} onChange={(event) => update("address", event.target.value)} maxLength={300} /></label>
          <label className="admin-span-two">Texto abaixo do nome no logotipo<input value={form.global_content.brand_tagline} onChange={(event) => updateGlobal("brand_tagline", event.target.value)} maxLength={100} /></label>
          <label>Texto do rodapé<input value={form.global_content.footer_tagline} onChange={(event) => updateGlobal("footer_tagline", event.target.value)} maxLength={300} /></label>
          <label>CNPJ ou registro empresarial<input value={form.global_content.business_registration} onChange={(event) => updateGlobal("business_registration", event.target.value)} maxLength={40} /></label>
          <label>Título do bloco de endereço<input value={form.global_content.footer_visit_title} onChange={(event) => updateGlobal("footer_visit_title", event.target.value)} maxLength={100} /></label>
          <label>Texto do link de mapa<input value={form.global_content.footer_map_label} onChange={(event) => updateGlobal("footer_map_label", event.target.value)} maxLength={100} /></label>
          <label>Título do bloco de horários<input value={form.global_content.footer_hours_title} onChange={(event) => updateGlobal("footer_hours_title", event.target.value)} maxLength={100} /></label>
          <label>Abre às<input type="time" step={1800} value={form.global_content.booking_opening_time} onChange={(event) => updateGlobal("booking_opening_time", event.target.value)} required /></label>
          <label>Fecha às<input type="time" step={1800} value={form.global_content.booking_closing_time} onChange={(event) => updateGlobal("booking_closing_time", event.target.value)} required /></label>
          <fieldset className="admin-weekday-fields admin-span-two">
            <legend>Dias de atendimento (também usados na disponibilidade de agendamento)</legend>
            {["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"].map((day, index) => (
              <label className="admin-checkbox" key={day}>
                <input
                  type="checkbox"
                  checked={form.global_content.booking_working_days.includes(index + 1)}
                  onChange={(event) => {
                    const selected = new Set(form.global_content.booking_working_days);
                    if (event.target.checked) selected.add(index + 1);
                    else selected.delete(index + 1);
                    updateGlobal("booking_working_days", [...selected].sort((a, b) => a - b));
                  }}
                />
                {day}
              </label>
            ))}
          </fieldset>
          <label>Título do bloco de contato<input value={form.global_content.footer_contact_title} onChange={(event) => updateGlobal("footer_contact_title", event.target.value)} maxLength={100} /></label>
          <label>Título dos links do rodapé<input value={form.global_content.footer_navigation_title} onChange={(event) => updateGlobal("footer_navigation_title", event.target.value)} maxLength={100} /></label>
          <label>Texto do botão de agendamento<input value={form.global_content.footer_booking_label} onChange={(event) => updateGlobal("footer_booking_label", event.target.value)} maxLength={100} /></label>
          <label>Destino do botão de agendamento<input value={form.global_content.footer_booking_href} onChange={(event) => updateGlobal("footer_booking_href", event.target.value)} maxLength={300} /></label>
          <label>Texto do crédito no rodapé<input value={form.global_content.footer_credit_label} onChange={(event) => updateGlobal("footer_credit_label", event.target.value)} maxLength={100} /></label>
          <label>Nome do crédito no rodapé<input value={form.global_content.footer_credit_name} onChange={(event) => updateGlobal("footer_credit_name", event.target.value)} maxLength={100} /></label>
          <label>Link do crédito no rodapé<input value={form.global_content.footer_credit_url} onChange={(event) => updateGlobal("footer_credit_url", event.target.value)} maxLength={300} /></label>
          <label>WhatsApp do crédito (DDI + número)<input value={form.global_content.footer_credit_whatsapp} onChange={(event) => updateGlobal("footer_credit_whatsapp", event.target.value.replace(/\D/g, ""))} maxLength={15} /></label>
          <label>Texto do telefone do crédito<input value={form.global_content.footer_credit_phone_label} onChange={(event) => updateGlobal("footer_credit_phone_label", event.target.value)} maxLength={40} /></label>
          <div className="admin-span-two">
            <LinkListEditor
              label="Menu principal"
              links={form.global_content.header_navigation}
              onChange={(links) => updateGlobal("header_navigation", links)}
            />
          </div>
          <div className="admin-span-two">
            <LinkListEditor
              label="Navegação inferior do celular"
              links={form.global_content.mobile_navigation}
              onChange={(links) => updateGlobal("mobile_navigation", links)}
            />
          </div>
          <div className="admin-span-two">
            <LinkListEditor
              label="Links do rodapé"
              links={form.global_content.footer_navigation}
              onChange={(links) => updateGlobal("footer_navigation", links)}
            />
          </div>
          <div className="admin-span-two">
            <LinkListEditor
              label="Links legais"
              links={form.global_content.legal_navigation}
              onChange={(links) => updateGlobal("legal_navigation", links)}
            />
          </div>
          <div className="admin-color-fields admin-span-two">
            <ColorField label="Cor primária" value={form.primary_color} onChange={(value) => update("primary_color", value)} />
            <ColorField label="Cor secundária" value={form.secondary_color} onChange={(value) => update("secondary_color", value)} />
            <ColorField label="Fundo" value={form.background_color} onChange={(value) => update("background_color", value)} />
            <ColorField label="Texto" value={form.text_color} onChange={(value) => update("text_color", value)} />
          </div>
          <label>Fonte de títulos<select value={form.heading_font} onChange={(event) => update("heading_font", event.target.value)}><FontOptions /></select></label>
          <label>Fonte de corpo<select value={form.body_font} onChange={(event) => update("body_font", event.target.value)}><FontOptions /></select></label>
          <label className="admin-range-field">
            Tamanho dos títulos ({form.title_scale}%)
            <input type="range" min={80} max={120} step={5} value={form.title_scale} onChange={(event) => update("title_scale", Number(event.target.value))} />
            <span>80% <span>120%</span></span>
          </label>
          <label className="admin-range-field">
            Tamanho das descrições ({form.description_scale}%)
            <input type="range" min={80} max={120} step={5} value={form.description_scale} onChange={(event) => update("description_scale", Number(event.target.value))} />
            <span>80% <span>120%</span></span>
          </label>
          {(error || settingsError || success) && <div className="admin-span-two"><AdminNotice error={error || settingsError || undefined} success={success} /></div>}
          <div className="admin-form-actions admin-span-two"><button className="button" disabled={saving}>{saving ? "Salvando..." : "Salvar configurações"}</button></div>
        </form>
      </section>
    </>
  );
}

function isSafeAdminHref(value: string) {
  return (value.startsWith("/") && !value.startsWith("//")) || /^https:\/\//i.test(value);
}

function LinkListEditor({ label, links, onChange }: { label: string; links: SiteLink[]; onChange: (links: SiteLink[]) => void }) {
  function updateLink(index: number, key: keyof SiteLink, value: string) {
    onChange(links.map((link, linkIndex) => linkIndex === index ? { ...link, [key]: value } : link));
  }

  return (
    <fieldset className="admin-link-list">
      <legend>{label}</legend>
      {links.map((link, index) => (
        <div className="admin-form-grid" key={`${label}-${index}`}>
          <label>Rótulo<input value={link.label} onChange={(event) => updateLink(index, "label", event.target.value)} maxLength={100} required /></label>
          <label>Destino<input value={link.href} onChange={(event) => updateLink(index, "href", event.target.value)} maxLength={300} required /></label>
          <button type="button" className="danger-action" onClick={() => onChange(links.filter((_, linkIndex) => linkIndex !== index))}>Remover link</button>
          <div className="admin-row-actions">
            <button type="button" disabled={index === 0} onClick={() => {
              const next = [...links];
              [next[index - 1], next[index]] = [next[index], next[index - 1]];
              onChange(next);
            }}>Mover para cima</button>
            <button type="button" disabled={index === links.length - 1} onClick={() => {
              const next = [...links];
              [next[index + 1], next[index]] = [next[index], next[index + 1]];
              onChange(next);
            }}>Mover para baixo</button>
          </div>
        </div>
      ))}
      <button type="button" className="admin-secondary-button" onClick={() => onChange([...links, { label: "", href: "" }])}>Adicionar link</button>
    </fieldset>
  );
}

function FontOptions() {
  return <>
    <option>Oswald</option>
    <option>Manrope</option>
    <option>Inter</option>
    <option>Montserrat</option>
    <option>Playfair Display</option>
    <option>Lora</option>
    <option>Roboto</option>
    <option>Poppins</option>
    <option>DM Sans</option>
    <option>Archivo</option>
    <option>Arial</option>
  </>;
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const presets = ["#00e6a0", "#b8f52a", "#38bdf8", "#f59e0b", "#f43f5e", "#a78bfa", "#f8fafc", "#080a09"];
  return (
    <label className="admin-color-field">
      {label}
      <span>
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={(event) => onChange(event.target.value)} />
        <input value={value} onChange={(event) => onChange(event.target.value)} pattern="^#[0-9A-Fa-f]{6}$" required />
      </span>
      <span className="admin-color-presets" aria-label={`Paleta de ${label.toLowerCase()}`}>
        {presets.map((color) => (
          <button
            aria-label={`Usar ${color} em ${label.toLowerCase()}`}
            aria-pressed={value.toLowerCase() === color}
            className="admin-color-preset"
            key={color}
            onClick={() => onChange(color)}
            style={{ backgroundColor: color }}
            title={color}
            type="button"
          />
        ))}
      </span>
    </label>
  );
}

type MediaEntry = { path: string; url: string; name: string };

async function loadMedia(): Promise<MediaEntry[]> {
  const storage = requireSupabase().storage.from("site-media");
  const folders = ["media", "settings", "pages", "services", "testimonials"];
  const results = await Promise.all(folders.map(async (folder) => {
    const { data, error } = await storage.list(folder, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
    if (error) throw error;
    return (data ?? [])
      .filter((file) => Boolean(file.id))
      .map((file) => {
        const path = `${folder}/${file.name}`;
        return { path, name: file.name, url: storage.getPublicUrl(path).data.publicUrl };
      });
  }));
  return results.flat();
}

export function MediaLibrary() {
  const { data: media, loading, error, reload } = useAsyncData(loadMedia, []);
  const [uploadUrl, setUploadUrl] = useState("");
  const [actionError, setActionError] = useState("");

  async function remove(item: MediaEntry) {
    if (!window.confirm(`Excluir a imagem “${item.name}”?`)) return;
    try {
      const { error: removeError } = await requireSupabase().storage.from("site-media").remove([item.path]);
      if (removeError) throw removeError;
      reload();
    } catch (reason) {
      setActionError(messageOf(reason));
    }
  }

  return (
    <>
      <AdminPageHeader title="Biblioteca de imagens" description="Envie, visualize e remova imagens públicas usadas pelo site." />
      {(error || actionError) && <AdminNotice error={actionError || error} />}
      <section className="admin-panel-card">
        <h2>Enviar imagem</h2>
        <p className="admin-muted">JPG, PNG ou WebP · máximo 8 MB. A imagem fica disponível publicamente.</p>
        <ImageUploader folder="media" value={uploadUrl} onUploaded={(url) => { setUploadUrl(url); reload(); }} />
      </section>
      <section className="admin-panel-card">
        <h2>Arquivos enviados</h2>
        {loading && <p>Carregando biblioteca...</p>}
        {!loading && media?.length === 0 && <p className="admin-muted">Nenhuma imagem encontrada.</p>}
        <div className="admin-media-grid">{media?.map((item) => (
          <article className="admin-media-item" key={item.path}>
            <img src={item.url} alt={item.name} loading="lazy" />
            <div><span title={item.path}>{item.name}</span><button type="button" className="danger-action" onClick={() => void remove(item)}>Excluir</button></div>
          </article>
        ))}</div>
      </section>
    </>
  );
}

