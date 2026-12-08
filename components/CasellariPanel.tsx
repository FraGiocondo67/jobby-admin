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
  uploaded_at: string;
  previous_expires_at: string | null;
  babysitting: boolean;
};

type RenewalItem = {
  user_id: string;
  name: string | null;
  type: string;
  expires_at: string;
  days_left: number;
  expired: boolean;
  verified: boolean;
};

function fmt(d: string | null | undefined) {
  return d ? new Date(d).toLocaleDateString(localeTag()) : "—";
}

/** Casellari Babysitting:
 * - "Da verificare": GET /api/admin/babysitting/casellari/pending — caricati
 *   (o ricaricati) e non ancora verificati, anche per fornitori già approvati;
 * - "Scadenze": GET /api/admin/renewals — verificati in scadenza entro 60
 *   giorni o già scaduti.
 * "Apri" mostra il dettaglio utente con il documento e i pulsanti di verifica. */
export default function CasellariPanel() {
  const t = useT();
  const [pending, setPending] = useState<PendingItem[] | null>(null);
  const [renewals, setRenewals] = useState<{ horizon_days: number; items: RenewalItem[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, r] = await Promise.all([
        apiFetch<{ items: PendingItem[] }>("/api/admin/babysitting/casellari/pending"),
        apiFetch<{ horizon_days: number; items: RenewalItem[] }>("/api/admin/renewals"),
      ]);
      setPending(p.items);
      setRenewals(r);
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
        <div className="card-title">{t("users.cas.pendingTitle")}</div>
        <div className="card-desc">{t("users.cas.pendingDesc")}</div>
        {pending === null && !error && <div className="empty-state">{t("common.loading")}</div>}
        {pending !== null && pending.length === 0 && <div className="empty-state">{t("users.cas.pendingEmpty")}</div>}
        {pending !== null && pending.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>{t("users.cas.colProvider")}</th>
                <th>{t("users.cas.colEmail")}</th>
                <th>{t("users.cas.colAccount")}</th>
                <th>{t("users.cas.colUploaded")}</th>
                <th>{t("users.cas.colPrevious")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pending.map((i) => (
                <tr key={i.user_id}>
                  <td>
                    {i.name || "—"}
                    {!i.babysitting && (
                      <div>
                        <span className="badge badge-gray">{t("users.cas.noBsListino")}</span>
                      </div>
                    )}
                  </td>
                  <td>{i.email || "—"}</td>
                  <td>
                    <span className={`badge ${i.user_status === "active" ? "badge-green" : "badge-amber"}`}>{i.user_status ? ttOr(`users.status.${i.user_status}`, i.user_status) : "—"}</span>
                  </td>
                  <td>{fmt(i.uploaded_at)}</td>
                  <td>{i.previous_expires_at ? t("users.cas.prevExpiry", { date: fmt(i.previous_expires_at) }) : t("users.cas.firstCheck")}</td>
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

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-title">{t("users.cas.renewTitle")}</div>
        <div className="card-desc">{t("users.cas.renewDesc", { days: renewals?.horizon_days ?? 60 })}</div>
        {renewals === null && !error && <div className="empty-state">{t("common.loading")}</div>}
        {renewals !== null && renewals.items.length === 0 && <div className="empty-state">{t("users.cas.renewEmpty")}</div>}
        {renewals !== null && renewals.items.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>{t("users.cas.colProvider")}</th>
                <th>{t("users.cas.colExpiry")}</th>
                <th>{t("users.cas.colDays")}</th>
                <th>{t("users.cas.colStatus")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {renewals.items.map((i) => (
                <tr key={i.user_id}>
                  <td>{i.name || "—"}</td>
                  <td>{fmt(i.expires_at)}</td>
                  <td>{i.expired ? t("users.cas.expiredFor", { n: -i.days_left }) : i.days_left}</td>
                  <td>
                    {i.expired ? (
                      <span className="badge badge-red">{t("users.cas.expired")}</span>
                    ) : (
                      <span className="badge badge-amber">{t("users.cas.expiring")}</span>
                    )}
                    {!i.verified && (
                      <div>
                        <span className="badge badge-gray">{t("users.cas.notVerified")}</span>
                      </div>
                    )}
                  </td>
                  <td>
                    <button className="btn btn-sm" onClick={() => setDetailId(i.user_id)}>
                      {t("users.cas.open")}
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
