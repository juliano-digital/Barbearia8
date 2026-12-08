import type { SiteGlobalContent } from "../types/database";

const weekDays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export function safeSiteHref(value: string, fallback = "/") {
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : fallback;
  } catch {
    return fallback;
  }
}

export function formatBusinessHours(content: SiteGlobalContent) {
  const days = [...new Set(content.booking_working_days)]
    .filter((day) => Number.isInteger(day) && day >= 1 && day <= 7)
    .sort((a, b) => a - b);
  if (!days.length) return "Atendimento sob consulta";

  const dayLabel = days.length > 1 && days.every((day, index) => index === 0 || day === days[index - 1] + 1)
    ? `${weekDays[days[0] - 1]} a ${weekDays[days[days.length - 1] - 1].toLowerCase()}`
    : days.map((day) => weekDays[day - 1].toLowerCase()).join(", ");
  const formatTime = (time: string) => {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    if (!match) return time;
    const hour = Number(match[1]);
    return `${hour}h${match[2] === "00" ? "" : match[2]}`;
  };
  return `${dayLabel}: ${formatTime(content.booking_opening_time)} às ${formatTime(content.booking_closing_time)}`;
}

export function formatClosedDays(content: SiteGlobalContent) {
  const workingDays = new Set(content.booking_working_days);
  const closedDays = weekDays.filter((_, index) => !workingDays.has(index + 1));
  if (!closedDays.length) return "";
  const label = closedDays.length > 1
    ? `${closedDays.slice(0, -1).join(", ")} e ${closedDays[closedDays.length - 1].toLowerCase()}`
    : closedDays[0];
  return `${label}: fechado`;
}
