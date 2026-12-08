"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import MissionDetail from "@/components/MissionDetail";
import {
  MISSION_STATUS_BADGE,
  MISSION_STATUS_LABEL,
  PAYMENT_STATUS_BADGE,
  PAYMENT_STATUS_LABEL,
  eur,
  fmtDateTime,
  personLabel,
  type MissionRow,
} from "@/lib/missions";

const PAGE_SIZE = 50;
const STATUS_TABS = [{ value: "", label: "Tutte" }].concat(
  Object.entries(MISSION_STATUS_LABEL).map(([value, label]) => ({ value, label }))
);

type ListOut = { items: MissionRow[]; total: number };

/** Lista missioni cross-verticale (sola lettura): GET /api/admin/missions
 * (backend/routers/admin_missions.py). Filtri sulla colonna `status`. */
export default function MissionsTable() {
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<ListOut | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  useEffect(() => {
    setOffset(0);
  }, [status, from, to]);

  useEffect(() => {
    let alive = true;
    setError(null);
    setData(null);
    const qs = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
    if (status) qs.set("status", status);
    if (from) qs.set("created_from", from);
    if (to) {
      // "fino al" incluso: il backend usa < created_to
      const d = new Date(to);
      d.setDate(d.getDate() + 1);
      qs.set("created_to", d.toISOString().slice(0, 10));
    }
    apiFetch<ListOut>(`/api/admin/missions?${qs}`)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e instanceof ApiError ? e.message : "Errore di caricamento"));
    return () => {
      alive = false;
    };
  }, [status, from, to, offset]);

  const rows = data?.items ?? null;

  return (
    <div className="card">
      <div className="card-title">Missioni</div>
      <div className="card-desc">Tutte le richieste di tutte le verticali. Clicca una riga per il dettaglio.</div>

      <div className="tabs wrap">
        {STATUS_TABS.map((t) => (
          <button key={t.value} className={`tab${status === t.value ? " active" : ""}`} onClick={() => setStatus(t.value)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="filters-bar">
        <label className="muted" style={{ fontSize: 13 }}>
          Create dal{" "}
          <input type="date" className="select-input" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="muted" style={{ fontSize: 13 }}>
          al <input type="date" className="select-input" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        {(from || to) && (
          <button className="btn btn-sm" onClick={() => (setFrom(""), setTo(""))}>
            Azzera date
          </button>
        )}
      </div>

      {error && <div className="error-box">{error}</div>}
      {rows === null && !error && <div className="empty-state">Caricamento...</div>}
      {rows !== null && rows.length === 0 && <div className="empty-state">Nessuna missione con questi filtri.</div>}

      {rows !== null && rows.length > 0 && (
        <>
          <table>
            <thead>
              <tr>
                <th>Titolo / Categoria</th>
                <th>Stato</th>
                <th>Cliente</th>
                <th>Fornitore</th>
                <th>Prezzo</th>
                <th>Pagamento</th>
                <th>Programmata</th>
                <th>Creata</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="clickable" onClick={() => setDetailId(m.id)}>
                  <td>
                    <div>{m.title || m.service_categories?.name_it || "—"}</div>
                    {m.title && m.service_categories && <div className="muted">{m.service_categories.name_it}</div>}
                  </td>
                  <td>
                    <span className={`badge ${MISSION_STATUS_BADGE[m.status] || "badge-gray"}`}>
                      {MISSION_STATUS_LABEL[m.status] || m.status}
                    </span>
                  </td>
                  <td>{personLabel(m.client)}</td>
                  <td>{m.provider ? personLabel(m.provider) : <span className="muted">—</span>}</td>
                  <td>{eur(m.price_agreed)}</td>
                  <td>
                    {m.payment_status ? (
                      <span className={`badge ${PAYMENT_STATUS_BADGE[m.payment_status] || "badge-gray"}`}>
                        {PAYMENT_STATUS_LABEL[m.payment_status] || m.payment_status}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{fmtDateTime(m.scheduled_at)}</td>
                  <td>{fmtDateTime(m.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
            <button className="btn btn-sm" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}>
              ← Precedenti
            </button>
            <span className="muted" style={{ fontSize: 13 }}>
              {offset + 1}–{offset + rows.length} di {data!.total}
            </span>
            <button
              className="btn btn-sm"
              disabled={offset + rows.length >= data!.total}
              onClick={() => setOffset((o) => o + PAGE_SIZE)}
            >
              Successive →
            </button>
          </div>
        </>
      )}

      {detailId && <MissionDetail missionId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
