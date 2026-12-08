"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import MissionDetail from "@/components/MissionDetail";
import { fmtDateTime } from "@/lib/missions";
import { useT } from "@/lib/LanguageContext";
import { tt, ttOr } from "@/lib/i18n";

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

const CLAIM_OUTCOMES = [
  { value: "dismiss", money: false },
  { value: "resolve_no_action", money: false },
  { value: "resolve_client", money: true },
  { value: "resolve_provider", money: true },
];

const phaseLabel = (p: string) => ttOr(`missions.disp.phase.${p}`, p);
const claimStatusLabel = (s: string) => ttOr(`missions.disp.claimStatus.${s}`, s);
const disputeStatusLabel = (s: string) => ttOr(`missions.disp.disputeStatus.${s}`, s);

function moneyText(m?: Money): string {
  if (!m || !m.gateway_action || m.gateway_action === "none") return m?.note ? ` ${m.note}` : "";
  return ` ${ttOr(`missions.disp.money.${m.gateway_action}`, m.gateway_action)} ${m.note || ""}`.trimEnd();
}

function AiRecommendation({ rec }: { rec: Record<string, unknown> | null }) {
  const t = useT();
  if (!rec || Object.keys(rec).length === 0) return null;
  return (
    <div className="detail-section">
      <div className="detail-section-title">{t("missions.disp.aiTitle")}</div>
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
  const t = useT();
  const [outcome, setOutcome] = useState("dismiss");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const o = CLAIM_OUTCOMES.find((x) => x.value === outcome)!;
    const warn = o.money ? `\n\n${t("missions.disp.moneyWarn")}` : "";
    if (!confirm(`${t("missions.disp.confirmOutcome", { label: t(`missions.disp.outcome.${o.value}`) })}${warn}`)) return;
    setBusy(true);
    setError(null);
    try {
      const out = await apiFetch<{ status: string; money?: Money }>(`/api/admin/claims/${claim.id}/resolve`, {
        method: "POST",
        body: { outcome, resolution_notes: notes.trim() },
      });
      onDone(`${t("missions.disp.claimClosed", { status: claimStatusLabel(out.status) })}${moneyText(out.money)}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("common.err.action"));
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-title">{t("missions.disp.closeClaim")}</div>
        <div className="card-desc">{claim.reason}</div>
        <div className="detail-section">
          {CLAIM_OUTCOMES.map((o) => (
            <label key={o.value} style={{ display: "block", marginBottom: 6 }}>
              <input type="radio" name="outcome" checked={outcome === o.value} onChange={() => setOutcome(o.value)} />{" "}
              {t(`missions.disp.outcome.${o.value}`)}
            </label>
          ))}
        </div>
        <textarea
          className="search-input"
          rows={3}
          placeholder={t("missions.disp.notesHistory")}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        {error && <div className="error-box">{error}</div>}
        <div className="row-actions" style={{ marginTop: 12, justifyContent: "flex-end" }}>
          <button className="btn btn-sm" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </button>
          <button className="btn btn-accent btn-sm" onClick={submit} disabled={busy}>
            {busy ? t("missions.disp.sending") : t("missions.disp.confirmBtn")}
          </button>
        </div>
      </div>
    </div>
  );
}

function ResolveDisputeModal({ dispute, onClose, onDone }: { dispute: Dispute; onClose: () => void; onDone: (msg: string) => void }) {
  const t = useT();
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: "client" | "provider") {
    const label = decision === "client" ? t("missions.disp.forClientCaps") : t("missions.disp.forProviderCaps");
    if (!confirm(t("missions.disp.confirmDispute", { label }))) return;
    setBusy(true);
    setError(null);
    try {
      const out = await apiFetch<{ resolution: string; money?: Money }>(`/api/admin/disputes/${dispute.id}/resolve`, {
        method: "POST",
        body: { decision, resolution_notes: notes.trim() },
      });
      onDone(`${t("missions.disp.disputeResolved", { resolution: disputeStatusLabel(out.resolution) })}${moneyText(out.money)}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("common.err.action"));
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-title">{t("missions.disp.resolveTitle")}</div>
        <div className="card-desc">{dispute.reason}</div>
        <AiRecommendation rec={dispute.ai_recommendation} />
        <textarea
          className="search-input"
          rows={3}
          placeholder={t("missions.disp.notesParties")}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        {error && <div className="error-box">{error}</div>}
        <div className="row-actions" style={{ marginTop: 12, justifyContent: "flex-end" }}>
          <button className="btn btn-sm" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </button>
          <button className="btn btn-sm" onClick={() => decide("provider")} disabled={busy}>
            {t("missions.disp.forProvider")}
          </button>
          <button className="btn btn-accent btn-sm" onClick={() => decide("client")} disabled={busy}>
            {t("missions.disp.forClient")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DisputesTable() {
  const t = useT();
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
      setError(e instanceof ApiError ? e.message : tt("common.err.load"));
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
      <div className="card-title">{t("missions.disp.title")}</div>
      <div className="card-desc">{t("missions.disp.desc")}</div>

      <div className="tabs">
        <button className={`tab${tab === "claims" ? " active" : ""}`} onClick={() => setTab("claims")}>
          {t("missions.disp.tabClaims")}{openClaims ? ` (${openClaims})` : ""}
        </button>
        <button className={`tab${tab === "disputes" ? " active" : ""}`} onClick={() => setTab("disputes")}>
          {t("missions.disp.tabDisputes")}{openDisputes ? ` (${openDisputes})` : ""}
        </button>
      </div>

      <div className="filters-bar">
        <label style={{ fontSize: 13 }}>
          <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> {t("missions.disp.onlyOpen")}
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
          {claimRows === null && !error && <div className="empty-state">{t("common.loading")}</div>}
          {claimRows !== null && claimRows.length === 0 && (
            <div className="empty-state">{onlyOpen ? t("missions.disp.noOpenClaims") : t("missions.disp.noClaims")}</div>
          )}
          {claimRows !== null && claimRows.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>{t("missions.disp.colOpened")}</th>
                  <th>{t("missions.disp.colReason")}</th>
                  <th>{t("missions.disp.colPhase")}</th>
                  <th>{t("missions.disp.colStatus")}</th>
                  <th>{t("missions.disp.colActions")}</th>
                </tr>
              </thead>
              <tbody>
                {claimRows.map((c) => (
                  <tr key={c.id}>
                    <td>{fmtDateTime(c.created_at)}</td>
                    <td>
                      <div>{c.reason}</div>
                      {c.description && <div className="muted">{c.description}</div>}
                      {c.resolution_notes && <div className="muted">{t("missions.disp.notes", { text: c.resolution_notes })}</div>}
                    </td>
                    <td>{phaseLabel(c.phase)}</td>
                    <td>
                      <span className={`badge ${CLAIM_OPEN.includes(c.status) ? "badge-amber" : "badge-gray"}`}>
                        {claimStatusLabel(c.status)}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-sm" onClick={() => setMissionId(c.mission_id)}>
                          {t("missions.disp.mission")}
                        </button>
                        {(c.status === "open" || c.status === "under_review") && (
                          <button className="btn btn-accent btn-sm" onClick={() => setResolveClaim(c)}>
                            {t("missions.disp.close")}
                          </button>
                        )}
                        {c.status === "escalated" && (
                          <button className="btn btn-sm" onClick={() => setTab("disputes")}>
                            {t("missions.disp.goDispute")}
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
          {disputeRows === null && !error && <div className="empty-state">{t("common.loading")}</div>}
          {disputeRows !== null && disputeRows.length === 0 && (
            <div className="empty-state">{onlyOpen ? t("missions.disp.noOpenDisputes") : t("missions.disp.noDisputes")}</div>
          )}
          {disputeRows !== null && disputeRows.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>{t("missions.disp.colOpened")}</th>
                  <th>{t("missions.disp.colReason")}</th>
                  <th>{t("missions.disp.colStatus")}</th>
                  <th>{t("missions.disp.colOutcome")}</th>
                  <th>{t("missions.disp.colActions")}</th>
                </tr>
              </thead>
              <tbody>
                {disputeRows.map((d) => (
                  <tr key={d.id}>
                    <td>{fmtDateTime(d.created_at)}</td>
                    <td>{d.reason}</td>
                    <td>
                      <span className={`badge ${DISPUTE_OPEN.includes(d.status) ? "badge-red" : "badge-gray"}`}>
                        {disputeStatusLabel(d.status)}
                      </span>
                    </td>
                    <td>
                      {d.resolution ? disputeStatusLabel(d.resolution) : "—"}
                      {d.resolved_at && <div className="muted">{fmtDateTime(d.resolved_at)}</div>}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-sm" onClick={() => setMissionId(d.mission_id)}>
                          {t("missions.disp.mission")}
                        </button>
                        {DISPUTE_OPEN.includes(d.status) && (
                          <button className="btn btn-accent btn-sm" onClick={() => setResolveDispute(d)}>
                            {t("missions.disp.resolve")}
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
