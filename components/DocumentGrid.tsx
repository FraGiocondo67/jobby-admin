"use client";

import { useT } from "@/lib/LanguageContext";

export type DocumentsRecord = {
  id_document_front?: string | null;
  id_document_back?: string | null;
  selfie_document?: string | null;
  presentation_photo?: string | null;
  casellario_doc?: string | null;
  driver_auth_doc?: string | null;
  visura_camerale?: string | null;
  lf_delega_signature?: string | null;
};

export const DOC_FIELDS: { key: keyof DocumentsRecord; optional?: boolean }[] = [
  { key: "id_document_front" },
  { key: "id_document_back" },
  { key: "selfie_document" },
  { key: "presentation_photo" },
  // Solo fornitori Babysitting — non mostrare "mancante" a tutti gli altri.
  { key: "casellario_doc", optional: true },
  // Solo fornitori Driver (autorizzazione NCC / licenza TAXI).
  { key: "driver_auth_doc", optional: true },
  { key: "visura_camerale" },
  // Solo Libretto Famiglia — non mostrare "mancante" per tutti gli altri.
  { key: "lf_delega_signature", optional: true },
];

/** Il casellario dal sito web può essere anche un PDF (data:application/pdf). */
export function isPdf(dataUri: string): boolean {
  return dataUri.startsWith("data:application/pdf");
}

export function downloadDataUri(dataUri: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUri;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Griglia documenti (base64 data URI, profiles_provider.documents) con
 * anteprima + download — usata sia dalla coda approvazione (PendingQueue)
 * sia dal dettaglio utente (UserDetail), Blocco 9. `visura_camerale` è
 * mostrata solo per attività di prossimità. */
export default function DocumentGrid({
  documents,
  isProximityBusiness,
  filenamePrefix,
}: {
  documents: DocumentsRecord | null | undefined;
  isProximityBusiness?: boolean;
  filenamePrefix: string;
}) {
  const t = useT();
  const docs = DOC_FIELDS.filter((f) => f.key !== "visura_camerale" || isProximityBusiness)
    .map((f) => ({ ...f, label: t(`users.doc.${f.key}`), value: (documents || {})[f.key] || null }))
    .filter((f) => !f.optional || f.value);
  const anyDoc = docs.some((d) => d.value);
  if (!anyDoc) return <span className="badge badge-amber">{t("users.doc.none")}</span>;
  return (
    <div className="doc-grid">
      {docs.map((d) =>
        d.value ? (
          <div key={d.key} className="doc-item">
            {isPdf(d.value) ? (
              // I browser bloccano l'apertura diretta di data:application/pdf in
              // una nuova scheda: per i PDF solo il download.
              <div className="doc-thumb doc-thumb-pdf">PDF</div>
            ) : (
              <a href={d.value} target="_blank" rel="noreferrer">
                <img src={d.value} alt={d.label} className="doc-thumb" />
              </a>
            )}
            <div className="doc-label">{d.label}</div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => downloadDataUri(d.value as string, `${filenamePrefix}_${d.key}.${isPdf(d.value as string) ? "pdf" : "jpg"}`)}
            >
              {t("common.download")}
            </button>
          </div>
        ) : (
          <div key={d.key} className="doc-item doc-missing">
            <div className="doc-thumb doc-thumb-empty" />
            <div className="doc-label">{d.label}</div>
            <span className="badge badge-amber">{t("users.doc.missing")}</span>
          </div>
        )
      )}
    </div>
  );
}
