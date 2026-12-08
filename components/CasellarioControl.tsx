"use client";

import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";

/** Verifica del casellario giudiziale Babysitting:
 * POST /api/admin/babysitting/{user_id}/casellario {verified}
 * (backend/routers/babysitting.py). È SEPARATA dall'approvazione generale
 * del provider (/admin/onboarding/{id}/decision non tocca
 * casellario_verified): senza questa, il badge "Controlli superati" mostrato
 * alle famiglie non diventa mai vero. Verificando, il backend imposta la
 * scadenza a 365 giorni e notifica il fornitore. */
export default function CasellarioControl({
  userId,
  verified,
  expiresAt,
  onChange,
}: {
  userId: string;
  verified: boolean | null | undefined;
  expiresAt?: string | null;
  onChange?: (verified: boolean, expiresAt: string | null) => void;
}) {
  const [state, setState] = useState<{ verified: boolean; expiresAt: string | null }>({
    verified: !!verified,
    expiresAt: expiresAt ?? null,
  });
  const [busy, setBusy] = useState(false);

  const expired = !!state.expiresAt && new Date(state.expiresAt).getTime() < Date.now();

  async function decide(v: boolean) {
    const msg = v
      ? "Confermi che il casellario è valido? Il fornitore otterrà il badge \"Controlli superati\" per 12 mesi."
      : "Respingere il casellario? Il fornitore verrà avvisato di ricaricarlo e perderà il badge.";
    if (!confirm(msg)) return;
    setBusy(true);
    try {
      const out = await apiFetch<{ casellario_verified: boolean; expires_at: string | null }>(
        `/api/admin/babysitting/${userId}/casellario`,
        { method: "POST", body: { verified: v } }
      );
      const next = { verified: out.casellario_verified, expiresAt: out.expires_at ?? null };
      setState(next);
      onChange?.(next.verified, next.expiresAt);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : "Errore durante l'operazione");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="casellario-control">
      <span className="doc-label">Verifica casellario</span>
      {state.verified && !expired ? (
        <span className="badge badge-green">verificato</span>
      ) : state.verified && expired ? (
        <span className="badge badge-red">scaduto</span>
      ) : (
        <span className="badge badge-amber">da verificare</span>
      )}
      {state.verified && state.expiresAt && (
        <span className="doc-label">scade il {new Date(state.expiresAt).toLocaleDateString("it-IT")}</span>
      )}
      <div className="row-actions">
        <button className="btn btn-accent btn-sm" disabled={busy} onClick={() => decide(true)}>
          {state.verified ? "Rinnova verifica" : "Verifica casellario"}
        </button>
        <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => decide(false)}>
          Respingi
        </button>
      </div>
    </div>
  );
}
