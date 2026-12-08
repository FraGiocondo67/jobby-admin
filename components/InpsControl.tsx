"use client";

import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";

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
  const t = useT();
  const [value, setValue] = useState(!!registered);
  const [busy, setBusy] = useState(false);

  async function set(v: boolean) {
    const msg = v ? t("users.inps.askYes") : t("users.inps.askNo");
    if (!confirm(msg)) return;
    setBusy(true);
    try {
      const out = await apiFetch<{ lf_inps_registered: boolean }>(`/api/admin/onboarding/${userId}/lf-inps`, {
        method: "POST",
        body: { registered: v },
      });
      setValue(out.lf_inps_registered);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : t("common.err.action"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="casellario-control">
      <span className="doc-label">{t("users.inps.lf")}</span>
      <span className={`badge ${delegaSigned ? "badge-green" : "badge-amber"}`}>
        {delegaSigned ? t("users.inps.delegaSigned") : t("users.inps.delegaUnsigned")}
      </span>
      <span className={`badge ${value ? "badge-green" : "badge-amber"}`}>{value ? t("users.inps.registered") : t("users.inps.waiting")}</span>
      <div className="row-actions">
        {value ? (
          <button className="btn btn-sm" disabled={busy} onClick={() => set(false)}>
            {t("users.inps.undo")}
          </button>
        ) : (
          <button className="btn btn-accent btn-sm" disabled={busy} onClick={() => set(true)}>
            {t("users.inps.confirm")}
          </button>
        )}
      </div>
    </div>
  );
}
