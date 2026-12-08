"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";
import UserDetail from "@/components/UserDetail";
import { ttOr } from "@/lib/i18n";
import {
  MISSION_STATUS_BADGE,
  PAYMENT_STATUS_BADGE,
  missionStatusLabel,
  paymentStatusLabel,
  eur,
  fmtDateTime,
  type Person,
} from "@/lib/missions";

type Detail = {
  mission: Record<string, any>;
  claims: Record<string, any>[];
  disputes: Record<string, any>[];
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "" || value === "—") return null;
  return (
    <div className="detail-field">
      <div className="detail-field-label">{label}</div>
      <div className="detail-field-value">{value}</div>
    </div>
  );
}

function isImageData(v: unknown): v is string {
  return typeof v === "string" && /^data:image\//.test(v);
}

/** Valore di brief_answers mostrato leggibile, senza interpretarlo:
 * immagini base64 come miniatura, oggetti/array come JSON indentato. */
function BriefValue({ value }: { value: unknown }) {
  const t = useT();
  if (value === null || value === undefined || value === "") return <span className="muted">—</span>;
  if (typeof value === "boolean") return <>{value ? t("common.yes") : t("common.no")}</>;
  if (isImageData(value)) {
    return (
      <a href={value} target="_blank" rel="noreferrer">
        <img src={value} alt="" style={{ maxWidth: 160, maxHeight: 120, borderRadius: 6 }} />
      </a>
    );
  }
  if (Array.isArray(value) && value.length > 0 && value.every(isImageData)) {
    return (
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {value.map((v, i) => (
          <a key={i} href={v} target="_blank" rel="noreferrer">
            <img src={v} alt="" style={{ maxWidth: 120, maxHeight: 90, borderRadius: 6 }} />
          </a>
        ))}
      </div>
    );
  }
  if (typeof value === "object") {
    return (
      <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: 12 }}>
        {JSON.stringify(value, null, 2)}
      </pre>
    );
  }
  return <>{String(value)}</>;
}

function PersonCard({ title, person, onOpen }: { title: string; person: Person; onOpen: (id: string) => void }) {
  const t = useT();
  return (
    <div className="detail-section">
      <div className="detail-section-title">{title}</div>
      {person ? (
        <div className="detail-grid">
          <Field label={t("missions.detail.name")} value={person.full_name} />
          <Field label={t("missions.detail.email")} value={person.email} />
          <Field label={t("missions.detail.phone")} value={person.phone} />
          <div className="detail-field">
            <button className="btn btn-sm" onClick={() => onOpen(person.id)}>
              {t("missions.detail.openUser")}
            </button>
          </div>
        </div>
      ) : (
        <div className="muted">{t("missions.detail.unassigned")}</div>
      )}
    </div>
  );
}

/** Dettaglio missione (sola lettura): GET /api/admin/missions/{id}
 * (backend/routers/admin_missions.py). */
export default function MissionDetail({ missionId, onClose }: { missionId: string; onClose: () => void }) {
  const t = useT();
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    setError(null);
    apiFetch<Detail>(`/api/admin/missions/${missionId}`)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e instanceof ApiError ? e.message : t("common.err.load")));
    return () => {
      alive = false;
    };
  }, [missionId]);

  const m = data?.mission;
  const brief: Record<string, unknown> = (m?.brief_answers as Record<string, unknown>) || {};
  const timeline: { label: string; at: string | null; extra?: string }[] = m
    ? [
        { label: t("missions.detail.tCreated"), at: m.created_at },
        { label: t("missions.detail.tConfirmed"), at: m.confirmed_at },
        { label: t("missions.detail.tCheckin"), at: m.checkin_at },
        { label: t("missions.detail.tCheckout"), at: m.checkout_at },
        {
          label: t("missions.detail.tCancelled"),
          at: m.cancelled_at,
          extra: [
            m.cancelled_by_user
              ? t("missions.detail.by", { name: m.cancelled_by_user.full_name || m.cancelled_by_user.email })
              : "",
            m.cancellation_reason ? t("missions.detail.reason", { reason: m.cancellation_reason }) : "",
          ]
            .filter(Boolean)
            .join(" — "),
        },
      ].filter((t) => t.at)
    : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 860 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-title">
          {m ? m.title || m.service_categories?.name_it || t("missions.detail.mission") : t("missions.detail.mission")}{" "}
          {m && (
            <span className={`badge ${MISSION_STATUS_BADGE[m.status] || "badge-gray"}`}>
              {missionStatusLabel(m.status)}
            </span>
          )}
        </div>
        <div className="card-desc">{t("missions.detail.id", { id: missionId })}</div>

        {error && <div className="error-box">{error}</div>}
        {!data && !error && <div className="empty-state">{t("common.loading")}</div>}

        {m && (
          <>
            <PersonCard title={t("missions.detail.client")} person={m.client} onOpen={setUserId} />
            <PersonCard title={t("missions.detail.provider")} person={m.provider} onOpen={setUserId} />

            <div className="detail-section">
              <div className="detail-section-title">{t("missions.detail.service")}</div>
              <div className="detail-grid">
                <Field label={t("missions.detail.category")} value={m.service_categories?.name_it} />
                <Field label={t("missions.detail.address")} value={[m.address, m.address_detail].filter(Boolean).join(", ")} />
                <Field label={t("missions.detail.scheduled")} value={fmtDateTime(m.scheduled_at)} />
                <Field label={t("missions.detail.duration")} value={m.duration_hours} />
                <Field label={t("missions.detail.description")} value={m.description} />
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">{t("missions.detail.economy")}</div>
              <div className="detail-grid">
                <Field label={t("missions.detail.priceAgreed")} value={eur(m.price_agreed)} />
                <Field
                  label={t("missions.detail.fee")}
                  value={m.platform_fee != null ? `${eur(m.platform_fee)}${m.platform_fee_pct != null ? ` (${m.platform_fee_pct}%)` : ""}` : null}
                />
                <Field label={t("missions.detail.payout")} value={eur(m.provider_payout)} />
                <Field
                  label={t("missions.detail.payment")}
                  value={
                    m.payment_status ? (
                      <span className={`badge ${PAYMENT_STATUS_BADGE[m.payment_status] || "badge-gray"}`}>
                        {paymentStatusLabel(m.payment_status)}
                      </span>
                    ) : null
                  }
                />
                <Field label={t("missions.detail.outside")} value={m.payment_outside_platform ? t("common.yes") : null} />
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">{t("missions.detail.timeline")}</div>
              <ol style={{ margin: 0, paddingLeft: 18 }}>
                {timeline.map((ev) => (
                  <li key={ev.label} style={{ marginBottom: 4 }}>
                    <strong>{ev.label}</strong> — {fmtDateTime(ev.at)}
                    {ev.extra ? <span className="muted"> ({ev.extra})</span> : null}
                  </li>
                ))}
              </ol>
            </div>

            {(m.client_notes || m.provider_notes || m.internal_notes) && (
              <div className="detail-section">
                <div className="detail-section-title">{t("missions.detail.notes")}</div>
                <div className="detail-grid">
                  <Field label={t("missions.detail.client")} value={m.client_notes} />
                  <Field label={t("missions.detail.provider")} value={m.provider_notes} />
                  <Field label={t("missions.detail.notesInternal")} value={m.internal_notes} />
                </div>
              </div>
            )}

            {Object.keys(brief).length > 0 && (
              <details className="detail-section">
                <summary className="detail-section-title" style={{ cursor: "pointer" }}>
                  {t("missions.detail.brief", { n: Object.keys(brief).length })}
                </summary>
                <table>
                  <tbody>
                    {Object.entries(brief).map(([k, v]) => (
                      <tr key={k}>
                        <td style={{ width: 200, verticalAlign: "top" }}>
                          <code>{k}</code>
                        </td>
                        <td>
                          <BriefValue value={v} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            )}

            {(data!.claims.length > 0 || data!.disputes.length > 0) && (
              <div className="detail-section">
                <div className="detail-section-title">{t("missions.detail.claimsDisputes")}</div>
                {data!.claims.map((c) => (
                  <div key={c.id} style={{ marginBottom: 6 }}>
                    <span className="badge badge-amber">
                      {t("missions.detail.claimBadge", { status: ttOr(`missions.disp.claimStatus.${c.status}`, c.status) })}
                    </span> {fmtDateTime(c.created_at)} — {c.reason}
                  </div>
                ))}
                {data!.disputes.map((d) => (
                  <div key={d.id} style={{ marginBottom: 6 }}>
                    <span className="badge badge-red">
                      {t("missions.detail.disputeBadge", { status: ttOr(`missions.disp.disputeStatus.${d.status}`, d.status) })}
                    </span> {fmtDateTime(d.created_at)} — {d.reason}
                    {d.resolution ? <span className="muted"> ({d.resolution})</span> : null}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <div className="row-actions" style={{ marginTop: 16, justifyContent: "flex-end" }}>
          <button className="btn btn-sm" onClick={onClose}>
            {t("common.close")}
          </button>
        </div>
      </div>
      {userId && (
        <div onClick={(e) => e.stopPropagation()}>
          <UserDetail userId={userId} onClose={() => setUserId(null)} />
        </div>
      )}
    </div>
  );
}
