"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import UserDetail from "@/components/UserDetail";
import {
  MISSION_STATUS_BADGE,
  MISSION_STATUS_LABEL,
  PAYMENT_STATUS_BADGE,
  PAYMENT_STATUS_LABEL,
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
  if (value === null || value === undefined || value === "") return <span className="muted">—</span>;
  if (typeof value === "boolean") return <>{value ? "Sì" : "No"}</>;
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
  return (
    <div className="detail-section">
      <div className="detail-section-title">{title}</div>
      {person ? (
        <div className="detail-grid">
          <Field label="Nome" value={person.full_name} />
          <Field label="Email" value={person.email} />
          <Field label="Telefono" value={person.phone} />
          <div className="detail-field">
            <button className="btn btn-sm" onClick={() => onOpen(person.id)}>
              Apri utente
            </button>
          </div>
        </div>
      ) : (
        <div className="muted">Non assegnato</div>
      )}
    </div>
  );
}

/** Dettaglio missione (sola lettura): GET /api/admin/missions/{id}
 * (backend/routers/admin_missions.py). */
export default function MissionDetail({ missionId, onClose }: { missionId: string; onClose: () => void }) {
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    setError(null);
    apiFetch<Detail>(`/api/admin/missions/${missionId}`)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e instanceof ApiError ? e.message : "Errore di caricamento"));
    return () => {
      alive = false;
    };
  }, [missionId]);

  const m = data?.mission;
  const brief: Record<string, unknown> = (m?.brief_answers as Record<string, unknown>) || {};
  const timeline: { label: string; at: string | null; extra?: string }[] = m
    ? [
        { label: "Creata", at: m.created_at },
        { label: "Confermata", at: m.confirmed_at },
        { label: "Check-in", at: m.checkin_at },
        { label: "Check-out", at: m.checkout_at },
        {
          label: "Annullata",
          at: m.cancelled_at,
          extra: [
            m.cancelled_by_user ? `da ${m.cancelled_by_user.full_name || m.cancelled_by_user.email}` : "",
            m.cancellation_reason ? `motivo: ${m.cancellation_reason}` : "",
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
          {m ? m.title || m.service_categories?.name_it || "Missione" : "Missione"}{" "}
          {m && (
            <span className={`badge ${MISSION_STATUS_BADGE[m.status] || "badge-gray"}`}>
              {MISSION_STATUS_LABEL[m.status] || m.status}
            </span>
          )}
        </div>
        <div className="card-desc">ID {missionId}</div>

        {error && <div className="error-box">{error}</div>}
        {!data && !error && <div className="empty-state">Caricamento...</div>}

        {m && (
          <>
            <PersonCard title="Cliente" person={m.client} onOpen={setUserId} />
            <PersonCard title="Fornitore" person={m.provider} onOpen={setUserId} />

            <div className="detail-section">
              <div className="detail-section-title">Servizio</div>
              <div className="detail-grid">
                <Field label="Categoria" value={m.service_categories?.name_it} />
                <Field label="Indirizzo" value={[m.address, m.address_detail].filter(Boolean).join(", ")} />
                <Field label="Programmata" value={fmtDateTime(m.scheduled_at)} />
                <Field label="Durata (ore)" value={m.duration_hours} />
                <Field label="Descrizione" value={m.description} />
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">Economia</div>
              <div className="detail-grid">
                <Field label="Prezzo concordato" value={eur(m.price_agreed)} />
                <Field
                  label="Commissione"
                  value={m.platform_fee != null ? `${eur(m.platform_fee)}${m.platform_fee_pct != null ? ` (${m.platform_fee_pct}%)` : ""}` : null}
                />
                <Field label="Al fornitore" value={eur(m.provider_payout)} />
                <Field
                  label="Pagamento"
                  value={
                    m.payment_status ? (
                      <span className={`badge ${PAYMENT_STATUS_BADGE[m.payment_status] || "badge-gray"}`}>
                        {PAYMENT_STATUS_LABEL[m.payment_status] || m.payment_status}
                      </span>
                    ) : null
                  }
                />
                <Field label="Pagato fuori piattaforma" value={m.payment_outside_platform ? "Sì" : null} />
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">Cronologia</div>
              <ol style={{ margin: 0, paddingLeft: 18 }}>
                {timeline.map((t) => (
                  <li key={t.label} style={{ marginBottom: 4 }}>
                    <strong>{t.label}</strong> — {fmtDateTime(t.at)}
                    {t.extra ? <span className="muted"> ({t.extra})</span> : null}
                  </li>
                ))}
              </ol>
            </div>

            {(m.client_notes || m.provider_notes || m.internal_notes) && (
              <div className="detail-section">
                <div className="detail-section-title">Note</div>
                <div className="detail-grid">
                  <Field label="Cliente" value={m.client_notes} />
                  <Field label="Fornitore" value={m.provider_notes} />
                  <Field label="Interne" value={m.internal_notes} />
                </div>
              </div>
            )}

            {Object.keys(brief).length > 0 && (
              <details className="detail-section">
                <summary className="detail-section-title" style={{ cursor: "pointer" }}>
                  Dettagli ({Object.keys(brief).length} campi)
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
                <div className="detail-section-title">Segnalazioni e dispute</div>
                {data!.claims.map((c) => (
                  <div key={c.id} style={{ marginBottom: 6 }}>
                    <span className="badge badge-amber">segnalazione · {c.status}</span> {fmtDateTime(c.created_at)} — {c.reason}
                  </div>
                ))}
                {data!.disputes.map((d) => (
                  <div key={d.id} style={{ marginBottom: 6 }}>
                    <span className="badge badge-red">disputa · {d.status}</span> {fmtDateTime(d.created_at)} — {d.reason}
                    {d.resolution ? <span className="muted"> ({d.resolution})</span> : null}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <div className="row-actions" style={{ marginTop: 16, justifyContent: "flex-end" }}>
          <button className="btn btn-sm" onClick={onClose}>
            Chiudi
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
