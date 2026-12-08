"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";
import MissionDetail from "@/components/MissionDetail";
import {
  MISSION_STATUSES,
  MISSION_STATUS_BADGE,
  PAYMENT_STATUS_BADGE,
  missionStatusLabel,
  paymentStatusLabel,
  eur,
  fmtDateTime,
  personLabel,
  type MissionRow,
} from "@/lib/missions";

const PAGE_SIZE = 50;
const STATUS_TABS: string[] = ["", ...MISSION_STATUSES];

type ListOut = { items: MissionRow[]; total: number };

/** Lista missioni cross-verticale (sola lettura): GET /api/admin/missions
 * (backend/routers/admin_missions.py). Filtri sulla colonna `status`. */
export default function MissionsTable() {
  const t = useT();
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
      .catch((e) => alive && setError(e instanceof ApiError ? e.message : t("common.err.load")));
    return () => {
      alive = false;
    };
  }, [status, from, to, offset]);

  const rows = data?.items ?? null;

  return (
    <div className="card">
      <div className="card-title">{t("missions.list.title")}</div>
      <div className="card-desc">{t("missions.list.desc")}</div>

      <div className="tabs wrap">
        {STATUS_TABS.map((s) => (
          <button key={s} className={`tab${status === s ? " active" : ""}`} onClick={() => setStatus(s)}>
            {s ? missionStatusLabel(s) : t("missions.list.all")}
          </button>
        ))}
      </div>

      <div className="filters-bar">
        <label className="muted" style={{ fontSize: 13 }}>
          {t("missions.list.from")}{" "}
          <input type="date" className="select-input" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="muted" style={{ fontSize: 13 }}>
          {t("missions.list.to")} <input type="date" className="select-input" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        {(from || to) && (
          <button className="btn btn-sm" onClick={() => (setFrom(""), setTo(""))}>
            {t("missions.list.clearDates")}
          </button>
        )}
      </div>

      {error && <div className="error-box">{error}</div>}
      {rows === null && !error && <div className="empty-state">{t("common.loading")}</div>}
      {rows !== null && rows.length === 0 && <div className="empty-state">{t("missions.list.empty")}</div>}

      {rows !== null && rows.length > 0 && (
        <>
          <table>
            <thead>
              <tr>
                <th>{t("missions.list.colTitle")}</th>
                <th>{t("missions.list.colStatus")}</th>
                <th>{t("missions.list.colClient")}</th>
                <th>{t("missions.list.colProvider")}</th>
                <th>{t("missions.list.colPrice")}</th>
                <th>{t("missions.list.colPayment")}</th>
                <th>{t("missions.list.colScheduled")}</th>
                <th>{t("missions.list.colCreated")}</th>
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
                      {missionStatusLabel(m.status)}
                    </span>
                  </td>
                  <td>{personLabel(m.client)}</td>
                  <td>{m.provider ? personLabel(m.provider) : <span className="muted">—</span>}</td>
                  <td>{eur(m.price_agreed)}</td>
                  <td>
                    {m.payment_status ? (
                      <span className={`badge ${PAYMENT_STATUS_BADGE[m.payment_status] || "badge-gray"}`}>
                        {paymentStatusLabel(m.payment_status)}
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
              {t("missions.list.prev")}
            </button>
            <span className="muted" style={{ fontSize: 13 }}>
              {t("missions.list.range", { from: offset + 1, to: offset + rows.length, total: data!.total })}
            </span>
            <button
              className="btn btn-sm"
              disabled={offset + rows.length >= data!.total}
              onClick={() => setOffset((o) => o + PAGE_SIZE)}
            >
              {t("missions.list.next")}
            </button>
          </div>
        </>
      )}

      {detailId && <MissionDetail missionId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
