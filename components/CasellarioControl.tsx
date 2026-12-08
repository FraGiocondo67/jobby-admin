"use client";

import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";
import { localeTag } from "@/lib/i18n";

/** Verifica del casellario giudiziale Babysitting:
 * POST /api/admin/babysitting/{user_id}/casellario {verified}
 * (backend/routers/babysitting.py). È SEPARATA dall'approvazione generale
 * del provider (/admin/onboarding/{id}/decision non tocca
 * casellario_verified): senza questa, il badge "Controlli superati" mostrato
 * alle famiglie non diventa mai vero. Verificando, il backend imposta la
 * scadenza a 365 giorni e notifica il fornitore. */
export default function CasellarioControl({
  userId,
  verified,
  expiresAt,
  onChange,
}: {
  userId: string;
  verified: boolean | null | undefined;
  expiresAt?: string | null;
  onChange?: (verified: boolean, expiresAt: string | null) => void;
}) {
  const t = useT();
  const [state, setState] = useState<{ verified: boolean; expiresAt: string | null }>({
    verified: !!verified,
    expiresAt: expiresAt ?? null,
  });
  const [busy, setBusy] = useState(false);

  const expired = !!state.expiresAt && new Date(state.expiresAt).getTime() < Date.now();

  async function decide(v: boolean) {
    const msg = v ? t("users.casellario.confirmOk") : t("users.casellario.confirmKo");
    if (!confirm(msg)) return;
    setBusy(true);
    try {
      const out = await apiFetch<{ casellario_verified: boolean; expires_at: string | null }>(
        `/api/admin/babysitting/${userId}/casellario`,
        { method: "POST", body: { verified: v } }
      );
      const next = { verified: out.casellario_verified, expiresAt: out.expires_at ?? null };
      setState(next);
      onChange?.(next.verified, next.expiresAt);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : t("common.err.action"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="casellario-control">
      <span className="doc-label">{t("users.casellario.label")}</span>
      {state.verified && !expired ? (
        <span className="badge badge-green">{t("users.casellario.verified")}</span>
      ) : state.verified && expired ? (
        <span className="badge badge-red">{t("users.casellario.expired")}</span>
      ) : (
        <span className="badge badge-amber">{t("users.casellario.toVerify")}</span>
      )}
      {state.verified && state.expiresAt && (
        <span className="doc-label">
          {t("users.casellario.expires", { date: new Date(state.expiresAt).toLocaleDateString(localeTag()) })}
        </span>
      )}
      <div className="row-actions">
        <button className="btn btn-accent btn-sm" disabled={busy} onClick={() => decide(true)}>
          {state.verified ? t("users.casellario.renew") : t("users.casellario.verify")}
        </button>
        <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => decide(false)}>
          {t("users.casellario.reject")}
        </button>
      </div>
    </div>
  );
}
