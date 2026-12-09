"use client";

import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";

/** Verifica dell'autorizzazione NCC / licenza TAXI dei fornitori Driver:
 * POST /api/admin/driver/{user_id}/authorization {verified}
 * (backend/routers/driver.py). Come il casellario, è SEPARATA
 * dall'approvazione generale del provider: senza questa il badge NCC/TAXI
 * verificato non diventa mai vero. A differenza del casellario non c'è
 * scadenza; se il fornitore ricarica il documento torna "da verificare". */
export default function DriverAuthControl({
  userId,
  verified,
  tipo,
  numero,
  onChange,
}: {
  userId: string;
  verified: boolean | null | undefined;
  tipo?: string | null;
  numero?: string | null;
  onChange?: (verified: boolean) => void;
}) {
  const t = useT();
  const [isVerified, setIsVerified] = useState(!!verified);
  const [busy, setBusy] = useState(false);

  async function decide(v: boolean) {
    if (!confirm(v ? t("users.driverAuth.confirmOk") : t("users.driverAuth.confirmKo"))) return;
    setBusy(true);
    try {
      const out = await apiFetch<{ driver_auth_verified: boolean }>(`/api/admin/driver/${userId}/authorization`, {
        method: "POST",
        body: { verified: v },
      });
      setIsVerified(out.driver_auth_verified);
      onChange?.(out.driver_auth_verified);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : t("common.err.action"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="casellario-control">
      <span className="doc-label">
        {t(tipo === "taxi" ? "users.driverAuth.taxi" : "users.driverAuth.ncc")}
        {numero ? ` · ${t("users.driverAuth.numero", { n: numero })}` : ""}
      </span>
      {isVerified ? (
        <span className="badge badge-green">{t("users.driverAuth.verified")}</span>
      ) : (
        <span className="badge badge-amber">{t("users.driverAuth.toVerify")}</span>
      )}
      <div className="row-actions">
        {!isVerified && (
          <button className="btn btn-accent btn-sm" disabled={busy} onClick={() => decide(true)}>
            {t("users.driverAuth.verify")}
          </button>
        )}
        <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => decide(false)}>
          {t("users.driverAuth.reject")}
        </button>
      </div>
    </div>
  );
}
