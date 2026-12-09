"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";
import { localeTag, ttOr } from "@/lib/i18n";
import DocumentGrid from "@/components/DocumentGrid";
import CasellarioControl from "@/components/CasellarioControl";
import DriverAuthControl from "@/components/DriverAuthControl";
import InpsControl from "@/components/InpsControl";

type UserDetailData = {
  user: Record<string, any>;
  client_profile?: Record<string, any>;
  provider_profile?: Record<string, any>;
};

function Field({ label, value }: { label: string; value: any }) {
  const t = useT();
  if (value === null || value === undefined || value === "") return null;
  const display = typeof value === "boolean" ? (value ? t("common.yes") : t("common.no")) : typeof value === "object" ? JSON.stringify(value) : String(value);
  return (
    <div className="detail-field">
      <div className="detail-field-label">{label}</div>
      <div className="detail-field-value">{display}</div>
    </div>
  );
}

/** Dettaglio utente completo: GET /admin/users/{id} (routers/admin_users.py
 * — endpoint già esistente ma mai collegato a nessuna UI finora, segnalato
 * dall'utente: "ogni user deve essere cliccabile e accedere a tutti i dati
 * registrati"). Mostra anagrafica + dati fiscali/indirizzo di entrambi i
 * profili (client e/o provider, indipendentemente da quale sia "attivo" lato
 * app) e tutti i documenti caricati in onboarding. */
export default function UserDetail({
  userId,
  onClose,
  onChanged,
}: {
  userId: string;
  onClose: () => void;
  /** Chiamato dopo una modifica (es. verifica casellario), per ricaricare la lista sottostante. */
  onChanged?: () => void;
}) {
  const t = useT();
  const [data, setData] = useState<UserDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  async function load() {
    setError(null);
    setData(null);
    try {
      const d = await apiFetch<UserDetailData>(`/api/admin/users/${userId}`);
      setData(d);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("common.err.load"));
    }
  }

  const u = data?.user;
  const cp = data?.client_profile;
  const pp = data?.provider_profile;
  const fiscal = pp?.fiscal_data || {};
  const business = pp?.business_data || {};

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-title">{t("users.detail.title")}</div>

        {error && <div className="error-box">{error}</div>}
        {!data && !error && <div className="empty-state">{t("common.loading")}</div>}

        {u && (
          <>
            <div className="detail-section">
              <div className="detail-section-title">{t("users.detail.account")}</div>
              <div className="detail-grid">
                <Field label={t("users.detail.name")} value={u.full_name} />
                <Field label={t("users.detail.email")} value={u.email} />
                <Field label={t("users.detail.emailVerified")} value={u.is_email_verified} />
                <Field label={t("users.detail.phone")} value={u.phone} />
                <Field label={t("users.detail.phoneVerified")} value={u.is_phone_verified} />
                <Field label={t("users.detail.role")} value={ttOr(`users.role.${u.role}`, u.role)} />
                <Field label={t("users.detail.status")} value={ttOr(`users.status.${u.status}`, u.status)} />
                <Field label={t("users.detail.cfAccount")} value={u.codice_fiscale} />
                <Field label={t("users.detail.lang")} value={u.preferred_lang} />
                <Field label={t("users.detail.created")} value={u.created_at && new Date(u.created_at).toLocaleString(localeTag())} />
                <Field label={t("users.detail.lastLogin")} value={u.last_login_at && new Date(u.last_login_at).toLocaleString(localeTag())} />
              </div>
            </div>

            {cp && (
              <div className="detail-section">
                <div className="detail-section-title">{t("users.detail.clientProfile")}</div>
                <div className="detail-grid">
                  <Field label={t("users.detail.address")} value={cp.address} />
                  <Field label={t("users.detail.searchRadius")} value={cp.search_radius_km} />
                  <Field label={t("users.detail.favCategories")} value={(cp.preferred_categories || []).join(", ")} />
                  <Field label={t("users.detail.trust")} value={cp.trust_score} />
                  <Field label={t("users.detail.totalMissions")} value={cp.total_missions} />
                  <Field label={t("users.detail.cancelledMissions")} value={cp.cancelled_missions} />
                  <Field label={t("users.detail.totalSpent")} value={cp.total_spent} />
                  <Field label={t("users.detail.avgRating")} value={cp.avg_rating} />
                </div>
              </div>
            )}

            {pp && (
              <>
                <div className="detail-section">
                  <div className="detail-section-title">
                    {t("users.detail.providerProfile")} {pp.is_proximity_business ? t("users.detail.proximitySuffix") : ""}
                  </div>
                  <div className="detail-grid">
                    <Field label={t("users.detail.bio")} value={pp.bio} />
                    <Field label={t("users.detail.hourlyRate")} value={pp.hourly_rate} />
                    <Field label={t("users.detail.skills")} value={(pp.skills || []).join(", ")} />
                    <Field label={t("users.detail.opRadius")} value={pp.operational_radius_km} />
                    <Field label={t("users.detail.availability")} value={pp.availability_status} />
                    <Field label={t("users.detail.kyc")} value={pp.kyc_status} />
                    <Field label={t("users.detail.trust")} value={pp.trust_score} />
                    <Field label={t("users.detail.totalMissions")} value={pp.total_missions} />
                    <Field label={t("users.detail.completedMissions")} value={pp.completed_missions} />
                    <Field label={t("users.detail.avgRating")} value={pp.avg_rating} />
                    <Field label={t("users.detail.totalEarned")} value={pp.total_earned} />
                  </div>
                </div>

                <div className="detail-section">
                  <div className="detail-section-title">{t("users.detail.fiscal")}</div>
                  <div className="detail-grid">
                    <Field label={t("users.detail.profileType")} value={fiscal.profile_type} />
                    <Field label={t("users.detail.dob")} value={fiscal.dob} />
                    <Field label={t("users.detail.cf")} value={fiscal.codice_fiscale} />
                    <Field label={t("users.detail.iban")} value={fiscal.iban} />
                    <Field label={t("users.detail.condizione")} value={fiscal.condizione_soggettiva} />
                    <Field label={t("users.detail.businessName")} value={business.business_name} />
                    <Field label={t("users.detail.vat")} value={business.vat_number} />
                    <Field label={t("users.detail.businessAddress")} value={business.address} />
                  </div>
                </div>

                <div className="detail-section">
                  <div className="detail-section-title">{t("users.detail.docs")}</div>
                  <DocumentGrid documents={pp.documents} isProximityBusiness={!!pp.is_proximity_business} filenamePrefix={userId} />
                  {/* Solo per chi ha caricato il casellario (fornitori Babysitting). */}
                  {pp.documents?.casellario_doc && (
                    <CasellarioControl
                      userId={userId}
                      verified={pp.documents.casellario_verified}
                      expiresAt={pp.documents.casellario_expires}
                      onChange={onChanged}
                    />
                  )}
                  {/* Solo per chi ha caricato autorizzazione NCC / licenza TAXI (fornitori Driver). */}
                  {pp.documents?.driver_auth_doc && (
                    <DriverAuthControl
                      userId={userId}
                      verified={pp.documents.driver_auth_verified}
                      tipo={pp.price_list?.driver?.tipo}
                      numero={pp.documents.driver_auth_numero}
                      onChange={onChanged}
                    />
                  )}
                  {fiscal.profile_type === "persona_lf" && (
                    <InpsControl
                      userId={userId}
                      registered={pp.documents?.lf_inps_registered}
                      delegaSigned={pp.documents?.lf_delega_signed}
                    />
                  )}
                </div>
              </>
            )}
          </>
        )}

        <div className="row-actions" style={{ marginTop: 16, justifyContent: "flex-end" }}>
          <button className="btn btn-sm" onClick={onClose}>
            {t("common.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
