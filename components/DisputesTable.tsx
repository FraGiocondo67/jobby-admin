"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import MissionDetail from "@/components/MissionDetail";
import { fmtDateTime } from "@/lib/missions";

/** Segnalazioni (claims) e dispute formali — backend/routers/disputes.py:
 *  GET  /api/admin/claims, POST /api/admin/claims/{id}/resolve {outcome, resolution_notes}
 *  GET  /api/admin/disputes, POST /api/admin/disputes/{id}/resolve {decision, resolution_notes}
 * Le risoluzioni a favore di una parte muovono denaro reale sul binario
 * Stripe (rimborso al cliente o rilascio al fornitore); sul Libretto
 * Famiglia l'eventuale storno resta manuale (lo segnala il backend). */

type Claim = {
  id: string;
  mission_id: string;
  client_id: string;
  phase: string;
  reason: string;
  description: string | null;
  status: string;
  created_at: string;
  dispute_id: string | null;
  resolution_notes: string | null;
};

type Dispute = {
  id: string;
  mission_id: string;
  opened_by: string;
  reason: string;
  status: string;
  resolution: string | null;
  resolution_notes: string | null;
  created_at: string;
  resolved_at: string | null;
  claim_id: string | null;
  ai_recommendation: Record<string, unknown> | null;
};

type Money = { gateway_action?: string; note?: string };

const CLAIM_OPEN = ["open", "under_review", "escalated"];
const DISPUTE_OPEN = ["open", "under_review"];

const PHASE_LABEL: Record<string, string> = {
  pre_execution: "prima del servizio",
  during_execution: "durante il servizio",
  post_execution_unpaid: "dopo il servizio (non pagato)",
  post_execution_paid: "dopo il servizio (pagato)",
};

const CLAIM_STATUS_LABEL: Record<string, string> = {
  open: "aperta",
  under_review: "in revisione",
  escalated: "passata a disputa",
  dismissed: "respinta",
  resolved_without_dispute: "risolta",
  resolved_via_dispute: "risolta con disputa",
};

const DISPUTE_STATUS_LABEL: Record<string, string> = {
  open: "aperta",
  under_review: "in revisione",
  resolved_client: "a favore del cliente",
  resolved_provider: "a favore del fornitore",
  cancelled: "annullata",
};

const CLAIM_OUTCOMES = [
  { value: "dismiss", label: "Respingi la segnalazione", money: false },
  { value: "resolve_no_action", label: "Chiudi senza movimenti di denaro", money: false },
  { value: "resolve_client", label: "A favore del cliente (rimborso)", money: true },
  { value: "resolve_provider", label: "A favore del fornitore (pagamento rilasciato)", money: true },
];

function moneyText(m?: Money): string {
  if (!m || !m.gateway_action || m.gateway_action === "none") return m?.note ? ` ${m.note}` : "";
  const label: Record<string, string> = {
    refunded: "Rimborso Stripe eseguito.",
    released: "Pagamento rilasciato al fornitore.",
    failed: "Movimento di denaro NON eseguito:",
  };
  return ` ${label[m.gateway_action] || m.gateway_action} ${m.note || ""}`.trimEnd();
}

function AiRecommendation({ rec }: { rec: Record<string, unknown> | null }) {
  if (!rec || Object.keys(rec).length === 0) return null;
  return (
    <div className="detail-section">
      <div className="detail-section-title">Raccomandazione AI (non vincolante)</div>
      <div className="detail-grid">
        {Object.entries(rec).map(([k, v]) => (
          <div key={k} className="detail-field">
            <div className="detail-field-label">{k}</div>
            <div className="detail-field-value">{typeof v === "object" ? JSON.stringify(v) : String(v)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResolveClaimModal({ claim, onClose, onDone }: { claim: Claim; onClose: () => void; onDone: (msg: string) => void }) {
  const [outcome, setOutcome] = useState("dismiss");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const o = CLAIM_OUTCOMES.find((x) => x.value === outcome)!;
    const warn = o.money ? "\n\nATTENZIONE: verrà eseguito un movimento di denaro reale su Stripe." : "";
    if (!confirm(`Confermi l'esito "${o.label}"?${warn}`)) return;
    setBusy(true);
    setError(null);
    try {
      const out = await apiFetch<{ status: string; money?: Money }>(`/api/admin/claims/${claim.id}/resolve`, {
        method: "POST",
        body: { outcome, resolution_notes: notes.trim() },
      });
      onDone(`Segnalazione chiusa (${CLAIM_STATUS_LABEL[out.status] || out.status}).${moneyText(out.money)}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Errore durante l'operazione");
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-title">Chiudi segnalazione</div>
        <div className="card-desc">{claim.reason}</div>
        <div className="detail-section">
          {CLAIM_OUTCOMES.map((o) => (
            <label key={o.value} style={{ display: "block", marginBottom: 6 }}>
              <input type="radio" name="outcome" checked={outcome === o.value} onChange={() => setOutcome(o.value)} />{" "}
              {o.label}
            </label>
          ))}
        </div>
        <textarea
          className="search-input"
          rows={3}
          placeholder="Note di risoluzione (visibili nello storico)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        {error && <div className="error-box">{error}</div>}
        <div className="row-actions" style={{ marginTop: 12, justifyContent: "flex-end" }}>
          <button className="btn btn-sm" onClick={onClose} disabled={busy}>
            Annulla
          </button>
          <button className="btn btn-accent btn-sm" onClick={submit} disabled={busy}>
            {busy ? "Invio..." : "Conferma esito"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ResolveDisputeModal({ dispute, onClose, onDone }: { dispute: Dispute; onClose: () => void; onDone: (msg: string) => void }) {
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: "client" | "provider") {
    const label = decision === "client" ? "a favore del CLIENTE (rimborso)" : "a favore del FORNITORE (pagamento rilasciato)";
    if (!confirm(`Risolvere la disputa ${label}?\n\nATTENZIONE: verrà eseguito un movimento di denaro reale su Stripe e la decisione non è modificabile.`)) return;
    setBusy(true);
    setError(null);
    try {
      const out = await apiFetch<{ resolution: string; money?: Money }>(`/api/admin/disputes/${dispute.id}/resolve`, {
        method: "POST",
        body: { decision, resolution_notes: notes.trim() },
      });
      onDone(`Disputa risolta: ${out.resolution}.${moneyText(out.money)}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Errore durante l'operazione");
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-title">Risolvi disputa</div>
        <div className="card-desc">{dispute.reason}</div>
        <AiRecommendation rec={dispute.ai_recommendation} />
        <textarea
          className="search-input"
          rows={3}
          placeholder="Note di risoluzione (inviate alle parti nella notifica)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        {error && <div className="error-box">{error}</div>}
        <div className="row-actions" style={{ marginTop: 12, justifyContent: "flex-end" }}>
          <button className="btn btn-sm" onClick={onClose} disabled={busy}>
            Annulla
          </button>
          <button className="btn btn-sm" onClick={() => decide("provider")} disabled={busy}>
            A favore del fornitore
          </button>
          <button className="btn btn-accent btn-sm" onClick={() => decide("client")} disabled={busy}>
            A favore del cliente
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DisputesTable() {
  const [tab, setTab] = useState<"claims" | "disputes">("claims");
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [claims, setClaims] = useState<Claim[] | null>(null);
  const [disputes, setDisputes] = useState<Dispute[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [missionId, setMissionId] = useState<string | null>(null);
  const [resolveClaim, setResolveClaim] = useState<Claim | null>(null);
  const [resolveDispute, setResolveDispute] = useState<Dispute | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [c, d] = await Promise.all([
        apiFetch<Claim[]>("/api/admin/claims"),
        apiFetch<Dispute[]>("/api/admin/disputes"),
      ]);
      setClaims(c);
      setDisputes(d);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Errore di caricamento");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function done(msg: string) {
    setResolveClaim(null);
    setResolveDispute(null);
    setNotice(msg);
    load();
  }

  const openClaims = claims?.filter((c) => CLAIM_OPEN.includes(c.status)).length ?? 0;
  const openDisputes = disputes?.filter((d) => DISPUTE_OPEN.includes(d.status)).length ?? 0;
  const claimRows = claims?.filter((c) => !onlyOpen || CLAIM_OPEN.includes(c.status)) ?? null;
  const disputeRows = disputes?.filter((d) => !onlyOpen || DISPUTE_OPEN.includes(d.status)) ?? null;

  return (
    <div className="card">
      <div className="card-title">Segnalazioni e dispute</div>
      <div className="card-desc">
        Le segnalazioni sono aperte dai clienti su una missione; se una parte chiede l&apos;intervento di JOBBY diventano una
        disputa formale, con raccomandazione AI.
      </div>

      <div className="tabs">
        <button className={`tab${tab === "claims" ? " active" : ""}`} onClick={() => setTab("claims")}>
          Segnalazioni{openClaims ? ` (${openClaims})` : ""}
        </button>
        <button className={`tab${tab === "disputes" ? " active" : ""}`} onClick={() => setTab("disputes")}>
          Dispute{openDisputes ? ` (${openDisputes})` : ""}
        </button>
      </div>

      <div className="filters-bar">
        <label style={{ fontSize: 13 }}>
          <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Solo aperte
        </label>
      </div>

      {notice && (
        <div className="empty-state" style={{ textAlign: "left" }}>
          {notice}
        </div>
      )}
      {error && <div className="error-box">{error}</div>}

      {tab === "claims" && (
        <>
          {claimRows === null && !error && <div className="empty-state">Caricamento...</div>}
          {claimRows !== null && claimRows.length === 0 && (
            <div className="empty-state">{onlyOpen ? "Nessuna segnalazione aperta." : "Nessuna segnalazione."}</div>
          )}
          {claimRows !== null && claimRows.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Aperta il</th>
                  <th>Motivo</th>
                  <th>Fase</th>
                  <th>Stato</th>
                  <th>Azioni</th>
                </tr>
              </thead>
              <tbody>
                {claimRows.map((c) => (
                  <tr key={c.id}>
                    <td>{fmtDateTime(c.created_at)}</td>
                    <td>
                      <div>{c.reason}</div>
                      {c.description && <div className="muted">{c.description}</div>}
                      {c.resolution_notes && <div className="muted">Note: {c.resolution_notes}</div>}
                    </td>
                    <td>{PHASE_LABEL[c.phase] || c.phase}</td>
                    <td>
                      <span className={`badge ${CLAIM_OPEN.includes(c.status) ? "badge-amber" : "badge-gray"}`}>
                        {CLAIM_STATUS_LABEL[c.status] || c.status}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-sm" onClick={() => setMissionId(c.mission_id)}>
                          Missione
                        </button>
                        {(c.status === "open" || c.status === "under_review") && (
                          <button className="btn btn-accent btn-sm" onClick={() => setResolveClaim(c)}>
                            Chiudi
                          </button>
                        )}
                        {c.status === "escalated" && (
                          <button className="btn btn-sm" onClick={() => setTab("disputes")}>
                            Vai alla disputa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {tab === "disputes" && (
        <>
          {disputeRows === null && !error && <div className="empty-state">Caricamento...</div>}
          {disputeRows !== null && disputeRows.length === 0 && (
            <div className="empty-state">{onlyOpen ? "Nessuna disputa aperta." : "Nessuna disputa."}</div>
          )}
          {disputeRows !== null && disputeRows.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Aperta il</th>
                  <th>Motivo</th>
                  <th>Stato</th>
                  <th>Esito</th>
                  <th>Azioni</th>
                </tr>
              </thead>
              <tbody>
                {disputeRows.map((d) => (
                  <tr key={d.id}>
                    <td>{fmtDateTime(d.created_at)}</td>
                    <td>{d.reason}</td>
                    <td>
                      <span className={`badge ${DISPUTE_OPEN.includes(d.status) ? "badge-red" : "badge-gray"}`}>
                        {DISPUTE_STATUS_LABEL[d.status] || d.status}
                      </span>
                    </td>
                    <td>
                      {d.resolution || "—"}
                      {d.resolved_at && <div className="muted">{fmtDateTime(d.resolved_at)}</div>}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-sm" onClick={() => setMissionId(d.mission_id)}>
                          Missione
                        </button>
                        {DISPUTE_OPEN.includes(d.status) && (
                          <button className="btn btn-accent btn-sm" onClick={() => setResolveDispute(d)}>
                            Risolvi
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {missionId && <MissionDetail missionId={missionId} onClose={() => setMissionId(null)} />}
      {resolveClaim && <ResolveClaimModal claim={resolveClaim} onClose={() => setResolveClaim(null)} onDone={done} />}
      {resolveDispute && <ResolveDisputeModal dispute={resolveDispute} onClose={() => setResolveDispute(null)} onDone={done} />}
    </div>
  );
}
