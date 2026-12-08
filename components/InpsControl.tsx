"use client";

import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";

/** Registrazione INPS del Libretto Famiglia (solo fornitori persona_lf):
 * POST /api/admin/onboarding/{user_id}/lf-inps {registered}
 * (backend/routers/provider_onboarding.py). Senza conferma il fornitore non
 * entra nei matching che la richiedono (es. Babysitting con Libretto
 * Famiglia), anche se approvato. Il fornitore riceve una notifica. */
export default function InpsControl({
  userId,
  registered,
  delegaSigned,
}: {
  userId: string;
  registered: boolean | null | undefined;
  delegaSigned: boolean | null | undefined;
}) {
  const [value, setValue] = useState(!!registered);
  const [busy, setBusy] = useState(false);

  async function set(v: boolean) {
    const msg = v
      ? "Confermi di aver verificato la registrazione INPS (Libretto Famiglia) di questo fornitore?"
      : "Segnare la registrazione INPS come NON completata? Il fornitore non riceverà richieste con Libretto Famiglia.";
    if (!confirm(msg)) return;
    setBusy(true);
    try {
      const out = await apiFetch<{ lf_inps_registered: boolean }>(`/api/admin/onboarding/${userId}/lf-inps`, {
        method: "POST",
        body: { registered: v },
      });
      setValue(out.lf_inps_registered);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : "Errore durante l'operazione");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="casellario-control">
      <span className="doc-label">Libretto Famiglia</span>
      <span className={`badge ${delegaSigned ? "badge-green" : "badge-amber"}`}>
        delega {delegaSigned ? "firmata" : "non firmata"}
      </span>
      <span className={`badge ${value ? "badge-green" : "badge-amber"}`}>INPS {value ? "registrato" : "in attesa"}</span>
      <div className="row-actions">
        {value ? (
          <button className="btn btn-sm" disabled={busy} onClick={() => set(false)}>
            Annulla conferma INPS
          </button>
        ) : (
          <button className="btn btn-accent btn-sm" disabled={busy} onClick={() => set(true)}>
            Conferma registrazione INPS
          </button>
        )}
      </div>
    </div>
  );
}
