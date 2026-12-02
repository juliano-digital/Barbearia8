export type BookableService = "cabelo" | "barba" | "combo-completo";

export type LocalBooking = {
  id: string;
  phone: string;
  date: string;
  time: string;
  service: BookableService;
};

const STORAGE_KEY = "fio-bruto:my-bookings:v1";

export function normalizeBookingPhone(phone: string) {
  return phone.replace(/\D/g, "");
}

export function isBookableService(value: unknown): value is BookableService {
  return value === "cabelo" || value === "barba" || value === "combo-completo";
}

function isLocalBooking(value: unknown): value is LocalBooking {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.phone === "string" &&
    typeof record.date === "string" &&
    typeof record.time === "string" &&
    isBookableService(record.service)
  );
}

export function readLocalBookings(): LocalBooking[] {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    throw new Error("Não foi possível ler os agendamentos salvos neste navegador.");
  }

  if (!Array.isArray(parsed) || !parsed.every(isLocalBooking)) {
    throw new Error("Os agendamentos salvos neste navegador estão em um formato inválido.");
  }

  return parsed;
}

export function saveLocalBooking(booking: LocalBooking) {
  const bookings = readLocalBookings().filter((saved) => saved.id !== booking.id);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([booking, ...bookings]));
}
