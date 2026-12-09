"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";
import { localeTag, ttOr } from "@/lib/i18n";
import UserDetail from "@/components/UserDetail";

type PendingItem = {
  user_id: string;
  name: string | null;
  email: string | null;
  user_status: string | null;
  driver_auth_tipo: "ncc" | "taxi";
  driver_auth_numero: string | null;
  uploaded_at: string | null;
  driver: boolean;
};

function fmt(d: string | null | undefined) {
  return d ? new Date(d).toLocaleDateString(localeTag()) : "—";
}

/** Autorizzazioni Driver (NCC / TAXI) da verificare:
 * GET /api/admin/driver/authorizations/pending — caricate (o ricaricate) e non
 * ancora verificate, anche per fornitori già approvati. Nessuna sezione
 * "Scadenze": nel modello dati l'autorizzazione non ha una data di scadenza.
 * "Apri e verifica" mostra il dettaglio utente con il documento e i pulsanti. */
export default function DriverAuthPanel() {
  const t = useT();
  const [pending, setPending] = useState<PendingItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const p = await apiFetch<{ items: PendingItem[] }>("/api/admin/driver/authorizations/pending");
      setPending(p.items);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("common.err.load"));
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      {error && <div className="error-box">{error}</div>}

      <div className="card">
        <div className="card-title">{t("users.drv.pendingTitle")}</div>
        <div className="card-desc">{t("users.drv.pendingDesc")}</div>
        {pending === null && !error && <div className="empty-state">{t("common.loading")}</div>}
        {pending !== null && pending.length === 0 && <div className="empty-state">{t("users.drv.pendingEmpty")}</div>}
        {pending !== null && pending.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>{t("users.cas.colProvider")}</th>
                <th>{t("users.cas.colEmail")}</th>
                <th>{t("users.cas.colAccount")}</th>
                <th>{t("users.drv.colType")}</th>
                <th>{t("users.drv.colNumber")}</th>
                <th>{t("users.cas.colUploaded")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pending.map((i) => (
                <tr key={i.user_id}>
                  <td>
                    {i.name || "—"}
                    {!i.driver && (
                      <div>
                        <span className="badge badge-gray">{t("users.drv.noDriverSkill")}</span>
                      </div>
                    )}
                  </td>
                  <td>{i.email || "—"}</td>
                  <td>
                    <span className={`badge ${i.user_status === "active" ? "badge-green" : "badge-amber"}`}>
                      {i.user_status ? ttOr(`users.status.${i.user_status}`, i.user_status) : "—"}
                    </span>
                  </td>
                  <td>{t(i.driver_auth_tipo === "taxi" ? "users.driverAuth.taxi" : "users.driverAuth.ncc")}</td>
                  <td>{i.driver_auth_numero || "—"}</td>
                  <td>{fmt(i.uploaded_at)}</td>
                  <td>
                    <button className="btn btn-accent btn-sm" onClick={() => setDetailId(i.user_id)}>
                      {t("users.cas.openVerify")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {detailId && <UserDetail userId={detailId} onClose={() => setDetailId(null)} onChanged={load} />}
    </>
  );
}
