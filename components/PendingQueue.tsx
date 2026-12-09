"use client";

import { Fragment, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";
import { ttOr } from "@/lib/i18n";
import DocumentGrid from "@/components/DocumentGrid";
import CasellarioControl from "@/components/CasellarioControl";
import DriverAuthControl from "@/components/DriverAuthControl";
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
  // Autorizzazione NCC / licenza TAXI (POST /driver/authorization).
  driver_auth_doc?: string | null;
  driver_auth_numero?: string | null;
  driver_auth_verified?: boolean | null;
  driver_auth_tipo?: "ncc" | "taxi" | null;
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


/** Coda di approvazione provider: GET /admin/onboarding/pending +
 * POST /admin/onboarding/{user_id}/decision (routers/provider_onboarding.py).
 * Mostra solo chi ha davvero completato il submit o è già in waitlist —
 * il filtro "in sospeso ma incompleto" lo fa già il backend. */
export default function PendingQueue() {
  const t = useT();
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
      setError(e instanceof ApiError ? e.message : t("common.err.load"));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDecision(userId: string, action: Action) {
    if (action === "reject" && !confirm(t("users.pending.confirmReject"))) return;
    setBusyId(userId);
    try {
      await apiFetch(`/api/admin/onboarding/${userId}/decision`, { method: "POST", body: { action } });
      setRows((prev) => (prev ? prev.filter((r) => r.user_id !== userId) : prev));
    } catch (e) {
      alert(e instanceof ApiError ? e.message : t("common.err.action"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="card">
      <div className="card-title">{t("users.pending.title")}</div>
      <div className="card-desc">{t("users.pending.desc")}</div>

      {error && <div className="error-box">{error}</div>}

      {rows === null && !error && <div className="empty-state">{t("common.loading")}</div>}
      {rows !== null && rows.length === 0 && <div className="empty-state">{t("users.pending.empty")}</div>}

      {rows !== null && rows.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>{t("users.list.colName")}</th>
              <th>{t("users.list.colEmail")}</th>
              <th>{t("users.pending.colBusiness")}</th>
              <th>{t("users.pending.colVat")}</th>
              <th>{t("users.pending.colProfile")}</th>
              <th>{t("users.list.colStatus")}</th>
              <th>{t("users.list.colActions")}</th>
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
                        <span className="badge badge-gray">{t("users.pending.fromWeb")}</span>
                      </div>
                    )}
                    {r.phone && <div className="doc-label">{r.phone}</div>}
                    {!!r.skills?.length && <div className="doc-label">{t("users.pending.services", { list: r.skills.join(", ") })}</div>}
                  </td>
                  <td>
                    {r.email}
                    {!r.email_verified && (
                      <div>
                        <span className="badge badge-amber">{t("users.pending.emailUnverified")}</span>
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
                          {t("users.pending.casellario", { state: r.casellario_verified ? t("users.pending.verified") : t("users.pending.toVerify") })}
                        </span>
                      </div>
                    )}
                    {r.driver_auth_doc && (
                      <div>
                        <span className={`badge ${r.driver_auth_verified ? "badge-green" : "badge-amber"}`}>
                          {t("users.pending.driverAuth", {
                            tipo: t(r.driver_auth_tipo === "taxi" ? "users.driverAuth.taxi" : "users.driverAuth.ncc"),
                            state: r.driver_auth_verified ? t("users.driverAuth.verified") : t("users.driverAuth.toVerify"),
                          })}
                        </span>
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-amber">{ttOr(`users.status.${r.provider_state || "pending"}`, r.provider_state || "pending")}</span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="btn btn-sm"
                        onClick={() => setExpandedId(expandedId === r.user_id ? null : r.user_id)}
                      >
                        {expandedId === r.user_id ? t("users.pending.hideDocs") : t("users.pending.docs")}
                      </button>
                      <button
                        className="btn btn-accent btn-sm"
                        disabled={busyId === r.user_id}
                        onClick={() => handleDecision(r.user_id, "approve")}
                      >
                        {t("users.pending.approve")}
                      </button>
                      <button
                        className="btn btn-sm"
                        disabled={busyId === r.user_id}
                        onClick={() => handleDecision(r.user_id, "waitlist")}
                      >
                        {t("users.pending.waitlist")}
                      </button>
                      <button
                        className="btn btn-sm"
                        disabled={busyId === r.user_id}
                        onClick={() => handleDecision(r.user_id, "suspend")}
                      >
                        {t("users.pending.suspend")}
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        disabled={busyId === r.user_id}
                        onClick={() => handleDecision(r.user_id, "reject")}
                      >
                        {t("users.pending.reject")}
                      </button>
                    </div>
                  </td>
                </tr>
                {expandedId === r.user_id && (
                  <tr>
                    <td colSpan={7}>
                      {r.signup_source === "web" && (
                        <div className="error-box">{t("users.pending.webNote")}</div>
                      )}
                      <DocumentGrid documents={r} isProximityBusiness={!!r.is_proximity_business} filenamePrefix={r.user_id} />
                      {/* L'approvazione qui sopra NON verifica il casellario: è una decisione a parte. */}
                      {r.casellario_doc && <CasellarioControl userId={r.user_id} verified={r.casellario_verified} />}
                      {/* Idem per l'autorizzazione NCC / licenza TAXI. */}
                      {r.driver_auth_doc && (
                        <DriverAuthControl
                          userId={r.user_id}
                          verified={r.driver_auth_verified}
                          tipo={r.driver_auth_tipo}
                          numero={r.driver_auth_numero}
                        />
                      )}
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
