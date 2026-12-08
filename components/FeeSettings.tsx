"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";

type FeeConfig = {
  visit_fixed_total: number;
  provider_share: number;
  client_share: number;
  recurring_total: number;
  recurring_after_month: number;
};

type FeeSegments = { provider: FeeConfig; business: FeeConfig };

const SEGMENTS: (keyof FeeSegments)[] = ["provider", "business"];

const FIELD_INFO: { key: keyof FeeConfig; step?: string }[] = [
  { key: "visit_fixed_total", step: "0.01" },
  { key: "provider_share", step: "0.01" },
  { key: "client_share", step: "0.01" },
  { key: "recurring_total", step: "0.01" },
  { key: "recurring_after_month", step: "1" },
];

/** Configurazione di "La commissione JOBBY" (schermata di onboarding lato
 * app, i18n.feeTitle) — GET/POST /admin/onboarding/fee
 * (routers/provider_onboarding.py, Blocco 9). Prima era un'unica
 * configurazione globale, non modificabile da nessun pannello (solo via
 * script/SQL diretto); ora è articolata per tipo di attività e modificabile
 * qui, un segmento alla volta. */
export default function FeeSettings() {
  const t = useT();
  const [data, setData] = useState<FeeSegments | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Record<string, number>>({});

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setError(null);
    try {
      const cfg = await apiFetch<FeeSegments>("/api/admin/onboarding/fee");
      setData(cfg);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("common.err.load"));
    }
  }

  function updateField(segment: keyof FeeSegments, field: keyof FeeConfig, value: number) {
    setData((prev) => (prev ? { ...prev, [segment]: { ...prev[segment], [field]: value } } : prev));
  }

  async function handleSave(segment: keyof FeeSegments) {
    if (!data) return;
    setSaving(segment);
    setError(null);
    try {
      const updated = await apiFetch<FeeSegments>("/api/admin/onboarding/fee", {
        method: "POST",
        body: { segment, ...data[segment] },
      });
      setData(updated);
      setSavedAt((prev) => ({ ...prev, [segment]: Date.now() }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("common.err.save"));
    } finally {
      setSaving(null);
    }
  }

  if (error && !data) {
    return (
      <div className="card">
        <div className="error-box">{error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card">
        <div className="empty-state">{t("common.loading")}</div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {error && (
        <div className="card">
          <div className="error-box">{error}</div>
        </div>
      )}
      {SEGMENTS.map((seg) => (
        <div className="card" key={seg}>
          <div className="card-title">{t(`fees.seg.${seg}`)}</div>
          <div className="card-desc">{t(`fees.seg.${seg}Desc`)}</div>

          <div className="fee-grid">
            {FIELD_INFO.map((f) => (
              <div key={f.key}>
                <label className="field-label">{t(`fees.field.${f.key}`)}</label>
                <input
                  className="search-input"
                  type="number"
                  step={f.step}
                  value={data[seg][f.key]}
                  onChange={(e) => updateField(seg, f.key, Number(e.target.value))}
                />
              </div>
            ))}
          </div>

          <div className="row-actions" style={{ marginTop: 14 }}>
            <button className="btn btn-accent btn-sm" disabled={saving === seg} onClick={() => handleSave(seg)}>
              {saving === seg ? t("common.saving") : t("common.save")}
            </button>
            {savedAt[seg] && !saving && <span className="badge badge-green">{t("common.saved")}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
