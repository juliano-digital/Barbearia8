export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type SiteSettings = {
  id: string;
  business_name: string;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  background_color: string;
  text_color: string;
  heading_font: string;
  body_font: string;
  title_scale: number;
  description_scale: number;
  contact_email: string | null;
  contact_phone: string | null;
  whatsapp_number: string | null;
  address: string | null;
  instagram_url: string | null;
  global_content: SiteGlobalContent;
  updated_at: string;
};

export type SiteLink = {
  label: string;
  href: string;
};

export type SiteGlobalContent = {
  brand_tagline: string;
  header_navigation: SiteLink[];
  mobile_navigation: SiteLink[];
  footer_tagline: string;
  footer_visit_title: string;
  footer_map_label: string;
  footer_hours_title: string;
  booking_opening_time: string;
  booking_closing_time: string;
  booking_working_days: number[];
  footer_contact_title: string;
  footer_navigation_title: string;
  footer_navigation: SiteLink[];
  legal_navigation: SiteLink[];
  footer_booking_label: string;
  footer_booking_href: string;
  business_registration: string;
  footer_credit_label: string;
  footer_credit_name: string;
  footer_credit_url: string;
  footer_credit_whatsapp: string;
  footer_credit_phone_label: string;
};

export type PageRecord = {
  id: string;
  slug: string;
  name: string;
  title: string;
  seo_description: string;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type PageSectionRecord = {
  id: string;
  page_id: string;
  section_key: string;
  component_type: "hero" | "text" | "service_grid" | "faq" | "testimonials" | "cta";
  content: Json;
  sort_order: number;
  is_visible: boolean;
  updated_at: string;
};

export type ServiceRecord = {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  body: string;
  image_url: string | null;
  price: number | null;
  duration_minutes: number | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type StoreProductRecord = {
  id: string;
  image_url: string;
  title: string;
  description: string;
  price: number;
  stock_quantity: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
};

export type FaqRecord = {
  id: string;
  question: string;
  answer: string;
  category: string;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type TestimonialRecord = {
  id: string;
  client_name: string;
  quote: string;
  rating: number;
  image_url: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ContactMessageRecord = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  service: string | null;
  message: string | null;
  status: "new" | "read" | "in_progress" | "closed";
  created_at: string;
};

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export type BookingRecord = {
  id: string;
  name: string;
  phone: string;
  service: "cabelo" | "barba" | "combo-completo";
  service_name: string;
  starts_at: string;
  ends_at: string;
  duration_minutes: 30 | 60;
  note: string | null;
  status: BookingStatus;
  created_at: string;
};

export type AnalyticsEventRecord = {
  id: string;
  event_type: "page_view" | "service_view" | "cta_click" | "contact_submit";
  page_path: string;
  component_key: string | null;
  visitor_id: string;
  created_at: string;
};

export type AdminUserRecord = {
  user_id: string;
  role: "owner" | "editor";
  created_at: string;
};

export type AnalyticsSummary = {
  page_views: number;
  unique_visitors: number;
  total_events: number;
  contact_submissions: number;
  top_pages: Array<{ page_path: string; views: number }>;
  top_services: Array<{ service: string | null; views: number }>;
  daily_views: Array<{ day: string; views: number }>;
};

export type Database = {
  public: {
    Tables: {
      site_settings: Table<SiteSettings, Omit<SiteSettings, "updated_at">>;
      pages: Table<PageRecord, Omit<PageRecord, "id" | "created_at" | "updated_at">>;
      page_sections: Table<PageSectionRecord, Omit<PageSectionRecord, "id" | "updated_at">>;
      services: Table<ServiceRecord, Omit<ServiceRecord, "id" | "created_at" | "updated_at">>;
      loja: Table<StoreProductRecord, Omit<StoreProductRecord, "id" | "created_at" | "updated_at">>;
      faqs: Table<FaqRecord, Omit<FaqRecord, "id" | "created_at" | "updated_at">>;
      testimonials: Table<TestimonialRecord, Omit<TestimonialRecord, "id" | "created_at" | "updated_at">>;
      contact_messages: Table<ContactMessageRecord, Omit<ContactMessageRecord, "id" | "created_at" | "status"> & { email?: string | null; service?: string | null; message?: string | null; status?: ContactMessageRecord["status"] }>;
      bookings: Table<BookingRecord, Omit<BookingRecord, "id" | "created_at">>;
      analytics_events: Table<AnalyticsEventRecord, Omit<AnalyticsEventRecord, "id" | "created_at">>;
      admin_users: Table<AdminUserRecord, Omit<AdminUserRecord, "created_at">>;
    };
    Views: Record<string, never>;
    Functions: {
      is_site_admin: { Args: Record<string, never>; Returns: boolean };
      is_site_owner: { Args: Record<string, never>; Returns: boolean };
      get_admin_analytics_summary: {
        Args: { p_start_date: string; p_end_date: string };
        Returns: Json;
      };
      get_available_booking_slots: {
        Args: { p_date: string; p_service: string };
        Returns: Array<{ slot: string }>;
      };
      get_booking_slots: {
        Args: { p_date: string; p_service: string };
        Returns: Array<{ slot: string; available: boolean }>;
      };
      reserve_booking: {
        Args: {
          p_name: string;
          p_phone: string;
          p_service: string;
          p_date: string;
          p_time: string;
          p_note?: string | null;
        };
        Returns: string;
      };
      update_booking_status: {
        Args: { p_booking_id: string; p_status: string };
        Returns: undefined;
      };
      delete_booking: {
        Args: { p_booking_id: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
