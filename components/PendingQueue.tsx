"use client";

import { Fragment, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import DocumentGrid from "@/components/DocumentGrid";
import CasellarioControl from "@/components/CasellarioControl";
import InpsControl from "@/components/InpsControl";

type PendingProvider = {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  contact_email: string;
  email_verified: boolean;
  provider_state: string;
  business_name: string | null;
  vat_number: string | null;
  codice_fiscale: string | null;
  provider_profile_type: string | null;
  address: string | null;
  casellario_verified: boolean | null;
  lf_delega_signed: boolean | null;
  lf_inps_registered: boolean | null;
  // BLOCCO 9: documenti caricati in onboarding (routers/provider_onboarding.py,
  // admin_pending()) — data URI base64 salvati in profiles_provider.documents.
  // Prima non venivano mai renderizzati in questo pannello.
  id_document_front: string | null;
  id_document_back: string | null;
  selfie_document: string | null;
  presentation_photo: string | null;
  casellario_doc: string | null;
  visura_camerale: string | null;
  is_proximity_business: boolean | null;
  lf_delega_signature: string | null;
  // 08/12/2026: "web" = iscritto dal sito (jobby web, /diventa-fornitore):
  // nessun onboarding KYC, quindi nessun documento d'identità né dato fiscale.
  signup_source?: "web" | "app";
  skills?: string[];
  phone?: string | null;
};

type Action = "approve" | "suspend" | "reject" | "waitlist" | "convert_lf";

const ACTION_LABELS: Record<Action, string> = {
  approve: "Approva",
  suspend: "Sospendi",
  reject: "Rifiuta",
  waitlist: "Lista d'attesa",
  convert_lf: "Proponi Libretto Famiglia",
};

/** Coda di approvazione provider: GET /admin/onboarding/pending +
 * POST /admin/onboarding/{user_id}/decision (routers/provider_onboarding.py).
 * Mostra solo chi ha davvero completato il submit o è già in waitlist —
 * il filtro "in sospeso ma incompleto" lo fa già il backend. */
export default function PendingQueue() {
  const [rows, setRows] = useState<PendingProvider[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const data = await apiFetch<PendingProvider[]>("/api/admin/onboarding/pending");
      setRows(data);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Errore di caricamento");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDecision(userId: string, action: Action) {
    if (action === "reject" && !confirm("Confermi il rifiuto di questo provider?")) return;
    setBusyId(userId);
    try {
      await apiFetch(`/api/admin/onboarding/${userId}/decision`, { method: "POST", body: { action } });
      setRows((prev) => (prev ? prev.filter((r) => r.user_id !== userId) : prev));
    } catch (e) {
      alert(e instanceof ApiError ? e.message : "Errore durante l'operazione");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="card">
      <div className="card-title">Provider in approvazione</div>
      <div className="card-desc">
        Registrazioni completate in attesa di una decisione, compresi i fornitori iscritti dal sito.
      </div>

      {error && <div className="error-box">{error}</div>}

      {rows === null && !error && <div className="empty-state">Caricamento...</div>}
      {rows !== null && rows.length === 0 && <div className="empty-state">Nessun provider in attesa al momento.</div>}

      {rows !== null && rows.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Email</th>
              <th>Attività</th>
              <th>P.IVA / CF</th>
              <th>Profilo</th>
              <th>Stato</th>
              <th>Azioni</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Fragment key={r.user_id}>
                <tr>
                  <td>
                    {r.full_name || "—"}
                    {r.signup_source === "web" && (
                      <div>
                        <span className="badge badge-gray">iscritto dal sito</span>
                      </div>
                    )}
                    {r.phone && <div className="doc-label">{r.phone}</div>}
                    {!!r.skills?.length && <div className="doc-label">Servizi: {r.skills.join(", ")}</div>}
                  </td>
                  <td>
                    {r.email}
                    {!r.email_verified && (
                      <div>
                        <span className="badge badge-amber">email non verificata</span>
                      </div>
                    )}
                  </td>
                  <td>{r.business_name || "—"}</td>
                  <td>{r.vat_number || r.codice_fiscale || "—"}</td>
                  <td>
                    {r.provider_profile_type || "—"}
                    {r.casellario_doc && (
                      <div>
                        <span className={`badge ${r.casellario_verified ? "badge-green" : "badge-amber"}`}>
                          casellario {r.casellario_verified ? "verificato" : "da verificare"}
                        </span>
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-amber">{r.provider_state || "pending"}</span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="btn btn-sm"
                        onClick={() => setExpandedId(expandedId === r.user_id ? null : r.user_id)}
                      >
                        {expandedId === r.user_id ? "Nascondi documenti" : "Documenti"}
                      </button>
                      <button
                        className="btn btn-accent btn-sm"
                        disabled={busyId === r.user_id}
                        onClick={() => handleDecision(r.user_id, "approve")}
                      >
                        {ACTION_LABELS.approve}
                      </button>
                      <button
                        className="btn btn-sm"
                        disabled={busyId === r.user_id}
                        onClick={() => handleDecision(r.user_id, "waitlist")}
                      >
                        {ACTION_LABELS.waitlist}
                      </button>
                      <button
                        className="btn btn-sm"
                        disabled={busyId === r.user_id}
                        onClick={() => handleDecision(r.user_id, "suspend")}
                      >
                        {ACTION_LABELS.suspend}
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        disabled={busyId === r.user_id}
                        onClick={() => handleDecision(r.user_id, "reject")}
                      >
                        {ACTION_LABELS.reject}
                      </button>
                    </div>
                  </td>
                </tr>
                {expandedId === r.user_id && (
                  <tr>
                    <td colSpan={7}>
                      {r.signup_source === "web" && (
                        <div className="error-box">
                          Iscritto dal sito: non ha fatto l&apos;onboarding dell&apos;app, quindi non ci sono documenti
                          d&apos;identità né dati fiscali da verificare. Approvandolo potrà ricevere richieste subito.
                        </div>
                      )}
                      <DocumentGrid documents={r} isProximityBusiness={!!r.is_proximity_business} filenamePrefix={r.user_id} />
                      {/* L'approvazione qui sopra NON verifica il casellario: è una decisione a parte. */}
                      {r.casellario_doc && <CasellarioControl userId={r.user_id} verified={r.casellario_verified} />}
                      {r.provider_profile_type === "persona_lf" && (
                        <InpsControl userId={r.user_id} registered={r.lf_inps_registered} delegaSigned={r.lf_delega_signed} />
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
