"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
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
  return d ? new Date(d).toLocaleDateString("it-IT") : "—";
}

/** Casellari Babysitting:
 * - "Da verificare": GET /api/admin/babysitting/casellari/pending — caricati
 *   (o ricaricati) e non ancora verificati, anche per fornitori già approvati;
 * - "Scadenze": GET /api/admin/renewals — verificati in scadenza entro 60
 *   giorni o già scaduti.
 * "Apri" mostra il dettaglio utente con il documento e i pulsanti di verifica. */
export default function CasellariPanel() {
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
      setError(e instanceof ApiError ? e.message : "Errore di caricamento");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      {error && <div className="error-box">{error}</div>}

      <div className="card">
        <div className="card-title">Da verificare</div>
        <div className="card-desc">
          Casellari caricati e non ancora verificati. L&apos;approvazione del fornitore non li verifica: finché non li
          verifichi qui, le famiglie non vedono il badge &quot;Controlli superati&quot;.
        </div>
        {pending === null && !error && <div className="empty-state">Caricamento...</div>}
        {pending !== null && pending.length === 0 && <div className="empty-state">Nessun casellario da verificare.</div>}
        {pending !== null && pending.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Fornitore</th>
                <th>Email</th>
                <th>Stato account</th>
                <th>Caricato il</th>
                <th>Verifica precedente</th>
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
                        <span className="badge badge-gray">listino babysitting non attivo</span>
                      </div>
                    )}
                  </td>
                  <td>{i.email || "—"}</td>
                  <td>
                    <span className={`badge ${i.user_status === "active" ? "badge-green" : "badge-amber"}`}>{i.user_status || "—"}</span>
                  </td>
                  <td>{fmt(i.uploaded_at)}</td>
                  <td>{i.previous_expires_at ? `scadenza ${fmt(i.previous_expires_at)}` : "prima verifica"}</td>
                  <td>
                    <button className="btn btn-accent btn-sm" onClick={() => setDetailId(i.user_id)}>
                      Apri e verifica
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-title">Scadenze</div>
        <div className="card-desc">
          Casellari verificati in scadenza entro {renewals?.horizon_days ?? 60} giorni o già scaduti. Alla scadenza il
          fornitore deve caricarne uno nuovo; il badge resta finché non lo respingi.
        </div>
        {renewals === null && !error && <div className="empty-state">Caricamento...</div>}
        {renewals !== null && renewals.items.length === 0 && <div className="empty-state">Nessun casellario in scadenza.</div>}
        {renewals !== null && renewals.items.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Fornitore</th>
                <th>Scadenza</th>
                <th>Giorni</th>
                <th>Stato</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {renewals.items.map((i) => (
                <tr key={i.user_id}>
                  <td>{i.name || "—"}</td>
                  <td>{fmt(i.expires_at)}</td>
                  <td>{i.expired ? `scaduto da ${-i.days_left}` : i.days_left}</td>
                  <td>
                    {i.expired ? (
                      <span className="badge badge-red">scaduto</span>
                    ) : (
                      <span className="badge badge-amber">in scadenza</span>
                    )}
                    {!i.verified && (
                      <div>
                        <span className="badge badge-gray">non verificato</span>
                      </div>
                    )}
                  </td>
                  <td>
                    <button className="btn btn-sm" onClick={() => setDetailId(i.user_id)}>
                      Apri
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
