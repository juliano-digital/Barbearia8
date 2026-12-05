import { isAnalyticsSummary } from "../lib/analytics";
import { requireSupabase, supabase } from "../lib/supabase";
import type {
  AnalyticsSummary,
  BookingRecord,
  BookingStatus,
  ContactMessageRecord,
  FaqRecord,
  PageRecord,
  PageSectionRecord,
  ServiceRecord,
  SiteSettings,
  StoreProductRecord,
  TestimonialRecord,
} from "../types/database";

const fallbackServices: ServiceRecord[] = [
  {
    id: "local-cabelo",
    slug: "cabelo",
    name: "Cabelo",
    short_description: "Corte desenhado para o seu formato, sua textura e seu jeito.",
    body: "Converse com o barbeiro sobre o corte que procura. O acabamento é adaptado ao seu cabelo, aos seus traços e à sua rotina.",
    image_url: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=960&q=85",
    price: null,
    duration_minutes: null,
    is_published: true,
    sort_order: 0,
    created_at: "",
    updated_at: "",
  },
  {
    id: "local-barba",
    slug: "barba",
    name: "Barba",
    short_description: "Desenho, volume e acabamento pensados para o seu rosto.",
    body: "Um atendimento dedicado ao desenho e ao acabamento da barba, alinhado ao formato do seu rosto e ao resultado que você procura.",
    image_url: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=960&q=85",
    price: null,
    duration_minutes: null,
    is_published: true,
    sort_order: 1,
    created_at: "",
    updated_at: "",
  },
  {
    id: "local-combo",
    slug: "combo-completo",
    name: "Combo completo",
    short_description: "Cabelo e barba no mesmo ritual. Você sai pronto por inteiro.",
    body: "Combine os cuidados de cabelo e barba em um único pedido. Os detalhes do horário são confirmados diretamente com a barbearia.",
    image_url: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=960&q=85",
    price: null,
    duration_minutes: null,
    is_published: true,
    sort_order: 2,
    created_at: "",
    updated_at: "",
  },
];

const fallbackFaqs: FaqRecord[] = [
  {
    id: "local-faq-booking",
    question: "Como faço para marcar um horário?",
    answer: "Na página de agendamento, escolha o serviço, a data e um horário disponível. A reserva fica pendente até a confirmação da barbearia.",
    category: "Agendamento",
    sort_order: 0,
    is_published: true,
    created_at: "",
    updated_at: "",
  },
  {
    id: "local-faq-reference",
    question: "Posso levar uma foto de referência?",
    answer: "Sim. A referência ajuda a conversa; o corte é ajustado ao seu cabelo, ao formato do rosto e ao resultado que você procura.",
    category: "Serviços",
    sort_order: 1,
    is_published: true,
    created_at: "",
    updated_at: "",
  },
  {
    id: "local-faq-combo",
    question: "Posso agendar cabelo e barba juntos?",
    answer: "Sim. Escolha o combo completo na página de agendamento e reserve um horário de 60 minutos.",
    category: "Serviços",
    sort_order: 2,
    is_published: true,
    created_at: "",
    updated_at: "",
  },
  {
    id: "local-faq-address",
    question: "Onde fica a barbearia?",
    answer: "O endereço será exibido aqui quando for informado nas configurações do painel administrativo.",
    category: "Localização",
    sort_order: 3,
    is_published: true,
    created_at: "",
    updated_at: "",
  },
];

export async function listPublicServices(): Promise<ServiceRecord[]> {
  if (!supabase) return fallbackServices;
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("is_published", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function getPublicService(slug: string): Promise<ServiceRecord | null> {
  if (!supabase) return fallbackServices.find((service) => service.slug === slug) ?? null;
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listPublicFaqs(): Promise<FaqRecord[]> {
  if (!supabase) return fallbackFaqs;
  const { data, error } = await supabase
    .from("faqs")
    .select("*")
    .eq("is_published", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listPublicTestimonials(): Promise<TestimonialRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .eq("is_published", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function getPublicPage(slug: string): Promise<PageRecord | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("pages")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listPublicSections(pageId: string): Promise<PageSectionRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("page_sections")
    .select("*")
    .eq("page_id", pageId)
    .eq("is_visible", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function submitContactMessage(
  message: { name: string; phone: string; service: string | null; message: string | null },
) {
  const client = requireSupabase();
  const { error } = await client.from("contact_messages").insert({
    ...message,
    email: null,
    status: "new",
  });
  if (error) throw error;
}

export async function listBookingSlots(date: string, service: string): Promise<Array<{ slot: string; available: boolean }>> {
  const { data, error } = await requireSupabase().rpc("get_booking_slots", {
    p_date: date,
    p_service: service,
  });
  if (error) throw error;
  return data ?? [];
}

export async function reserveBooking(values: {
  name: string;
  phone: string;
  service: string;
  date: string;
  time: string;
  note: string | null;
}) {
  const { data, error } = await requireSupabase().rpc("reserve_booking", {
    p_name: values.name,
    p_phone: values.phone,
    p_service: values.service,
    p_date: values.date,
    p_time: values.time,
    p_note: values.note,
  });
  if (error) throw error;
  return data;
}

export async function listBookings(): Promise<BookingRecord[]> {
  const { data, error } = await requireSupabase()
    .from("bookings")
    .select("*")
    .order("starts_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function updateBookingStatus(id: string, status: BookingStatus) {
  const { error } = await requireSupabase().rpc("update_booking_status", {
    p_booking_id: id,
    p_status: status,
  });
  if (error) throw error;
}

export async function deleteBooking(id: string) {
  const { error } = await requireSupabase().rpc("delete_booking", {
    p_booking_id: id,
  });
  if (error) throw error;
}

export async function listAdminPages(): Promise<PageRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client.from("pages").select("*").order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function savePage(
  values: Pick<PageRecord, "slug" | "name" | "title" | "seo_description" | "is_published" | "sort_order">,
  id?: string,
): Promise<string> {
  const client = requireSupabase();
  if (id) {
    const { error } = await client.from("pages").update(values).eq("id", id);
    if (error) throw error;
    return id;
  }
  const { data, error } = await client.from("pages").insert(values).select("id").single();
  if (error) throw error;
  return data.id;
}

export async function deletePage(id: string) {
  const { error } = await requireSupabase().from("pages").delete().eq("id", id);
  if (error) throw error;
}

export async function listAdminSections(pageId: string): Promise<PageSectionRecord[]> {
  const { data, error } = await requireSupabase()
    .from("page_sections")
    .select("*")
    .eq("page_id", pageId)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function savePageSection(
  values: Pick<PageSectionRecord, "page_id" | "section_key" | "component_type" | "content" | "sort_order" | "is_visible">,
  id?: string,
) {
  const client = requireSupabase();
  if (id) {
    const { error } = await client.from("page_sections").update(values).eq("id", id);
    if (error) throw error;
    return;
  }
  const { error } = await client.from("page_sections").insert(values);
  if (error) throw error;
}

export async function deletePageSection(id: string) {
  const { error } = await requireSupabase().from("page_sections").delete().eq("id", id);
  if (error) throw error;
}

export async function listAdminServices(): Promise<ServiceRecord[]> {
  const { data, error } = await requireSupabase()
    .from("services")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function saveService(
  values: Pick<ServiceRecord, "slug" | "name" | "short_description" | "body" | "image_url" | "price" | "duration_minutes" | "is_published" | "sort_order">,
  id?: string,
) {
  const client = requireSupabase();
  if (id) {
    const { error } = await client.from("services").update(values).eq("id", id);
    if (error) throw error;
    return;
  }
  const { error } = await client.from("services").insert(values);
  if (error) throw error;
}

export async function deleteService(id: string) {
  const { error } = await requireSupabase().from("services").delete().eq("id", id);
  if (error) throw error;
}

export async function listPublicStoreProducts(): Promise<StoreProductRecord[]> {
  const { data, error } = await requireSupabase()
    .from("loja")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function listAdminStoreProducts(): Promise<StoreProductRecord[]> {
  const { data, error } = await requireSupabase()
    .from("loja")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function saveStoreProduct(
  values: Pick<StoreProductRecord, "image_url" | "title" | "description" | "price" | "stock_quantity" | "is_available">,
  id?: string,
) {
  const client = requireSupabase();
  if (id) {
    const { error } = await client.from("loja").update(values).eq("id", id);
    if (error) throw error;
    return;
  }
  const { error } = await client.from("loja").insert(values);
  if (error) throw error;
}

export async function deleteStoreProduct(id: string) {
  const { error } = await requireSupabase().from("loja").delete().eq("id", id);
  if (error) throw error;
}

export async function listAdminFaqs(): Promise<FaqRecord[]> {
  const { data, error } = await requireSupabase()
    .from("faqs")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function saveFaq(
  values: Pick<FaqRecord, "question" | "answer" | "category" | "sort_order" | "is_published">,
  id?: string,
) {
  const client = requireSupabase();
  if (id) {
    const { error } = await client.from("faqs").update(values).eq("id", id);
    if (error) throw error;
    return;
  }
  const { error } = await client.from("faqs").insert(values);
  if (error) throw error;
}

export async function deleteFaq(id: string) {
  const { error } = await requireSupabase().from("faqs").delete().eq("id", id);
  if (error) throw error;
}

export async function listAdminTestimonials(): Promise<TestimonialRecord[]> {
  const { data, error } = await requireSupabase()
    .from("testimonials")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function saveTestimonial(
  values: Pick<TestimonialRecord, "client_name" | "quote" | "rating" | "image_url" | "is_published" | "sort_order">,
  id?: string,
) {
  const client = requireSupabase();
  if (id) {
    const { error } = await client.from("testimonials").update(values).eq("id", id);
    if (error) throw error;
    return;
  }
  const { error } = await client.from("testimonials").insert(values);
  if (error) throw error;
}

export async function deleteTestimonial(id: string) {
  const { error } = await requireSupabase().from("testimonials").delete().eq("id", id);
  if (error) throw error;
}

export async function listContactMessages(): Promise<ContactMessageRecord[]> {
  const { data, error } = await requireSupabase()
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function updateContactStatus(
  id: string,
  status: ContactMessageRecord["status"],
) {
  const { error } = await requireSupabase()
    .from("contact_messages")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteContactMessage(id: string) {
  const { error } = await requireSupabase()
    .from("contact_messages")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function updateSiteSettings(
  values: Omit<SiteSettings, "id" | "updated_at">,
) {
  const { error } = await requireSupabase()
    .from("site_settings")
    .update(values)
    .eq("id", "global");
  if (error) throw error;
}

export async function getAdminAnalyticsSummary(
  startDate: string,
  endDate: string,
): Promise<AnalyticsSummary> {
  const { data, error } = await requireSupabase().rpc(
    "get_admin_analytics_summary",
    { p_start_date: startDate, p_end_date: endDate },
  );
  if (error) throw error;
  if (!data || !isAnalyticsSummary(data)) {
    throw new Error("O Supabase retornou um resumo de analytics inválido.");
  }
  return data;
}

