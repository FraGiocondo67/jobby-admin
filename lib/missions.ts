/** Etichette e helper condivisi da Missioni e Dispute. */

export const MISSION_STATUS_LABEL: Record<string, string> = {
  draft: "Bozza",
  published: "Pubblicata",
  matched: "Abbinata",
  confirmed: "Confermata",
  in_progress: "In corso",
  completed: "Completata",
  reviewed: "Recensita",
  disputed: "In disputa",
  cancelled: "Annullata",
};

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

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: "In attesa",
  held: "Trattenuto",
  released: "Rilasciato",
  refunded: "Rimborsato",
  failed: "Fallito",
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
  return v ? new Date(v).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" }) : "—";
}

export function eur(v: number | string | null | undefined): string {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString("it-IT", { style: "currency", currency: "EUR" }) : String(v);
}

export function personLabel(p: Person): string {
  if (!p) return "—";
  return p.full_name || p.email || p.id.slice(0, 8);
}
