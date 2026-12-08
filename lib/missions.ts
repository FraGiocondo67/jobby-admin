import { localeTag, ttOr } from "./i18n";

/** Etichette e helper condivisi da Missioni e Dispute. */

export const MISSION_STATUSES = [
  "draft",
  "published",
  "matched",
  "confirmed",
  "in_progress",
  "completed",
  "reviewed",
  "disputed",
  "cancelled",
] as const;

/** Etichetta tradotta dello stato missione (valore grezzo se sconosciuto). */
export function missionStatusLabel(s: string): string {
  return ttOr(`missions.status.${s}`, s);
}

/** Etichetta tradotta dello stato pagamento (valore grezzo se sconosciuto). */
export function paymentStatusLabel(s: string): string {
  return ttOr(`missions.pay.${s}`, s);
}

export const MISSION_STATUS_BADGE: Record<string, string> = {
  draft: "badge-gray",
  published: "badge-amber",
  matched: "badge-amber",
  confirmed: "badge-green",
  in_progress: "badge-green",
  completed: "badge-green",
  reviewed: "badge-green",
  disputed: "badge-red",
  cancelled: "badge-gray",
};

export const PAYMENT_STATUS_BADGE: Record<string, string> = {
  pending: "badge-gray",
  held: "badge-amber",
  released: "badge-green",
  refunded: "badge-gray",
  failed: "badge-red",
};

export type Person = { id: string; full_name: string | null; email: string | null; phone?: string | null } | null;

export type MissionRow = {
  id: string;
  title: string | null;
  status: string;
  payment_status: string | null;
  address: string | null;
  scheduled_at: string | null;
  duration_hours: number | null;
  price_agreed: number | null;
  created_at: string;
  client: Person;
  provider: Person;
  service_categories: { name_it: string; slug: string } | null;
};

export function fmtDateTime(v: string | null | undefined): string {
  return v ? new Date(v).toLocaleString(localeTag(), { dateStyle: "short", timeStyle: "short" }) : "—";
}

export function eur(v: number | string | null | undefined): string {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString(localeTag(), { style: "currency", currency: "EUR" }) : String(v);
}

export function personLabel(p: Person): string {
  if (!p) return "—";
  return p.full_name || p.email || p.id.slice(0, 8);
}
