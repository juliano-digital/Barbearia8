import { supabase } from "./supabase";
import type { AnalyticsEventRecord, AnalyticsSummary, Json } from "../types/database";

const consentKey = "fio-bruto-analytics-consent";
const visitorKey = "fio-bruto-visitor-id";

export function readAnalyticsConsent(): "accepted" | "rejected" | null {
  const value = window.localStorage.getItem(consentKey);
  return value === "accepted" || value === "rejected" ? value : null;
}

export function saveAnalyticsConsent(value: "accepted" | "rejected") {
  window.localStorage.setItem(consentKey, value);
}

export function clearAnalyticsConsent() {
  window.localStorage.removeItem(consentKey);
}

export function getVisitorId() {
  const stored = window.sessionStorage.getItem(visitorKey);
  if (stored) return stored;

  const visitorId = window.crypto.randomUUID();
  window.sessionStorage.setItem(visitorKey, visitorId);
  return visitorId;
}

export async function trackEvent(
  event: AnalyticsEventRecord["event_type"],
  pagePath: string,
  componentKey: string | null = null,
) {
  if (!supabase || readAnalyticsConsent() !== "accepted") return;

  const { error } = await supabase.from("analytics_events").insert({
    event_type: event,
    page_path: pagePath.slice(0, 300),
    component_key: componentKey?.slice(0, 80) ?? null,
    visitor_id: getVisitorId(),
  });

  if (error) console.error("Falha ao registrar evento de analytics:", error.message);
}

export function isAnalyticsSummary(value: Json): value is AnalyticsSummary {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const summary = value as { [key: string]: Json | undefined };
  const hasCountedRows = (
    rows: Json | undefined,
    requiredString: string,
  ): boolean =>
    Array.isArray(rows) &&
    rows.every(
      (row) =>
        typeof row === "object" &&
        row !== null &&
        !Array.isArray(row) &&
        (typeof row[requiredString] === "string" ||
          (requiredString === "service" && row[requiredString] === null)) &&
        typeof row.views === "number",
    );

  return (
    typeof summary.page_views === "number" &&
    typeof summary.unique_visitors === "number" &&
    typeof summary.total_events === "number" &&
    typeof summary.contact_submissions === "number" &&
    hasCountedRows(summary.top_pages, "page_path") &&
    hasCountedRows(summary.top_services, "service") &&
    hasCountedRows(summary.daily_views, "day")
  );
}
