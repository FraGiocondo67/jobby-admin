"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";
import MestieriManager from "@/components/MestieriManager";
import QuestionsEditor from "@/components/QuestionsEditor";

type CategoryQuestion = { id: string; text: string; type: "choice" | "multi"; options: string[] };

type AdminCategoryRow = {
  id: string;
  slug: string;
  name_it: string;
  name_en: string;
  name_fr?: string | null;
  name_de?: string | null;
  name_ru?: string | null;
  icon: string | null;
  category_type: "standard" | "proximity" | "payment_service";
  requires_kyc: boolean;
  is_active: boolean;
  sort_order: number;
  questions?: CategoryQuestion[];
};

const TYPE_TABS: { value: string; key: string }[] = [
  { value: "", key: "all" },
  { value: "standard", key: "standard" },
  { value: "proximity", key: "proximity" },
  { value: "payment_service", key: "paymentTab" },
];

/** BLOCCO 20d: traduzioni facoltative dei nomi (FR/DE/RU). Vuote = la app
 * e jobby-web mostrano il nome inglese in quella lingua. */
const EXTRA_LANGS = [
  { field: "name_de", key: "nameDe" },
  { field: "name_fr", key: "nameFr" },
  { field: "name_ru", key: "nameRu" },
] as const;

const EMPTY_NEW = { slug: "", name_it: "", name_en: "", name_fr: "", name_de: "", name_ru: "", category_type: "standard", icon: "", sort_order: 0, requires_kyc: true };

/** Gestione categorie: GET/POST/PUT /admin/categories (routers/categories.py,
 * Blocco 9 — prima non esisteva alcuna gestione admin su Postgres, solo una
 * versione Mongo ritirata nel Blocco 7, vedi commento nel router). Azioni
 * disponibili: crea, attiva/disattiva e modifica nome/icona/ordinamento.
 * Niente commissione: in questo schema non è un campo della categoria
 * (gestita per-verticale altrove), a differenza del vecchio modello Mongo. */
export default function CategoriesTable() {
  const t = useT();
  const [rows, setRows] = useState<AdminCategoryRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminCategoryRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState<typeof EMPTY_NEW | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [showMestieri, setShowMestieri] = useState(false);
  const [editingQuestions, setEditingQuestions] = useState<AdminCategoryRow | null>(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setError(null);
    try {
      const data = await apiFetch<{ categories: AdminCategoryRow[] }>(`/api/admin/categories`);
      setRows(data.categories);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("common.err.load"));
    }
  }

  async function handleToggle(row: AdminCategoryRow) {
    setBusyId(row.id);
    try {
      const res = await apiFetch<{ id: string; is_active: boolean }>(`/api/admin/categories/${row.id}/toggle`, {
        method: "POST",
      });
      setRows((prev) => (prev ? prev.map((r) => (r.id === row.id ? { ...r, is_active: res.is_active } : r)) : prev));
    } catch (e) {
      alert(e instanceof ApiError ? e.message : t("common.err.action"));
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveEdit() {
    if (!editing) return;
    setSaving(true);
    try {
      const updated = await apiFetch<AdminCategoryRow>(`/api/admin/categories/${editing.id}`, {
        method: "PUT",
        body: {
          name_it: editing.name_it,
          name_en: editing.name_en,
          // stringa vuota = traduzione rimossa (il backend la salva come NULL)
          name_fr: editing.name_fr ?? "",
          name_de: editing.name_de ?? "",
          name_ru: editing.name_ru ?? "",
          icon: editing.icon,
          sort_order: editing.sort_order,
          requires_kyc: editing.requires_kyc,
        },
      });
      setRows((prev) => (prev ? prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)) : prev));
      setEditing(null);
    } catch (e) {
      alert(e instanceof ApiError ? e.message : t("common.err.save"));
    } finally {
      setSaving(false);
    }
  }

  async function handleCreate() {
    if (!creating) return;
    setCreateError(null);
    const slug = creating.slug.trim();
    if (!slug || !creating.name_it.trim() || !creating.name_en.trim()) {
      setCreateError(t("cats.form.required"));
      return;
    }
    setSaving(true);
    try {
      const created = await apiFetch<AdminCategoryRow>(`/api/admin/categories`, {
        method: "POST",
        body: {
          slug,
          name_it: creating.name_it.trim(),
          name_en: creating.name_en.trim(),
          name_fr: creating.name_fr.trim() || null,
          name_de: creating.name_de.trim() || null,
          name_ru: creating.name_ru.trim() || null,
          category_type: creating.category_type,
          icon: creating.icon || null,
          sort_order: creating.sort_order,
          requires_kyc: creating.requires_kyc,
        },
      });
      setRows((prev) => (prev ? [...prev, created] : [created]));
      setCreating(null);
    } catch (e) {
      setCreateError(e instanceof ApiError ? e.message : t("common.err.create"));
    } finally {
      setSaving(false);
    }
  }

  const filtered = rows?.filter((r) => !type || r.category_type === type) ?? null;

  return (
    <div className="card">
      <div className="card-title">{t("cats.card.title")}</div>
      <div className="card-desc">{t("cats.card.desc")}</div>

      <div className="row-actions" style={{ marginBottom: 10 }}>
        <button className="btn btn-accent btn-sm" onClick={() => { setCreateError(null); setCreating({ ...EMPTY_NEW }); }}>
          {t("cats.card.new")}
        </button>
      </div>

      <div className="tabs">
        {TYPE_TABS.map((tab) => (
          <button key={tab.value} className={`tab${type === tab.value ? " active" : ""}`} onClick={() => setType(tab.value)}>
            {t(`cats.type.${tab.key}`)}
          </button>
        ))}
      </div>

      {error && <div className="error-box">{error}</div>}
      {filtered === null && !error && <div className="empty-state">{t("common.loading")}</div>}
      {filtered !== null && filtered.length === 0 && <div className="empty-state">{t("cats.card.empty")}</div>}

      {filtered !== null && filtered.length > 0 && (
        <table>
          <thead>
            <tr>
              <th></th>
              <th>{t("cats.col.nameIt")}</th>
              <th>{t("cats.col.nameEn")}</th>
              <th>{t("cats.card.translations")}</th>
              <th>{t("cats.col.slug")}</th>
              <th>{t("cats.col.type")}</th>
              <th>{t("cats.col.kyc")}</th>
              <th>{t("cats.col.order")}</th>
              <th>{t("cats.col.status")}</th>
              <th>{t("cats.col.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td style={{ fontSize: 20 }}>{c.icon || "—"}</td>
                <td>{c.name_it}</td>
                <td>{c.name_en}</td>
                <td>
                  {(() => {
                    const missing = EXTRA_LANGS.filter((l) => !c[l.field]).map((l) => l.field.slice(5).toUpperCase());
                    return missing.length === 0 ? (
                      <span className="badge badge-green">DE · FR · RU</span>
                    ) : (
                      <span className="badge badge-amber">{t("cats.card.missingTr", { list: missing.join(", ") })}</span>
                    );
                  })()}
                </td>
                <td>
                  <span className="badge badge-gray">{c.slug}</span>
                </td>
                <td>{t(`cats.type.${c.category_type}`)}</td>
                <td>{c.requires_kyc ? t("common.yes") : t("common.no")}</td>
                <td>{c.sort_order}</td>
                <td>
                  <span className={`badge ${c.is_active ? "badge-green" : "badge-gray"}`}>
                    {c.is_active ? t("cats.active") : t("cats.inactive")}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    <button className="btn btn-sm" onClick={() => setEditing(c)}>
                      {t("common.edit")}
                    </button>
                    <button className="btn btn-sm" onClick={() => setEditingQuestions(c)}>
                      {t("cats.fields")}{c.questions?.length ? ` (${c.questions.length})` : ""}
                    </button>
                    {c.slug === "artigiani" && (
                      <button className="btn btn-sm" onClick={() => setShowMestieri(true)}>
                        {t("cats.mestieriBtn")}
                      </button>
                    )}
                    <button
                      className={`btn btn-sm ${c.is_active ? "" : "btn-accent"}`}
                      disabled={busyId === c.id}
                      onClick={() => handleToggle(c)}
                    >
                      {c.is_active ? t("common.deactivate") : t("common.activate")}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {editing && (
        <div className="modal-backdrop" onClick={() => !saving && setEditing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="card-title">{t("cats.form.editTitle", { slug: editing.slug })}</div>
            <label className="field-label">{t("cats.col.nameIt")}</label>
            <input
              className="search-input"
              value={editing.name_it}
              onChange={(e) => setEditing({ ...editing, name_it: e.target.value })}
            />
            <label className="field-label">{t("cats.col.nameEn")}</label>
            <input
              className="search-input"
              value={editing.name_en}
              onChange={(e) => setEditing({ ...editing, name_en: e.target.value })}
            />
            {EXTRA_LANGS.map((l) => (
              <div key={l.field}>
                <label className="field-label">{t(`cats.col.${l.key}`)}</label>
                <input
                  className="search-input"
                  value={editing[l.field] || ""}
                  onChange={(e) => setEditing({ ...editing, [l.field]: e.target.value })}
                />
              </div>
            ))}
            <div className="detail-field-label">{t("cats.form.trHint")}</div>
            <label className="field-label">{t("cats.form.icon")}</label>
            <input
              className="search-input"
              value={editing.icon || ""}
              onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
            />
            <label className="field-label">{t("cats.form.order")}</label>
            <input
              className="search-input"
              type="number"
              value={editing.sort_order}
              onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })}
            />
            <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={editing.requires_kyc}
                onChange={(e) => setEditing({ ...editing, requires_kyc: e.target.checked })}
              />
              {t("cats.form.kyc")}
            </label>
            <div className="row-actions" style={{ marginTop: 14, justifyContent: "flex-end" }}>
              <button className="btn btn-sm" disabled={saving} onClick={() => setEditing(null)}>
                {t("common.cancel")}
              </button>
              <button className="btn btn-accent btn-sm" disabled={saving} onClick={handleSaveEdit}>
                {saving ? t("common.saving") : t("common.save")}
              </button>
            </div>
          </div>
        </div>
      )}

      {creating && (
        <div className="modal-backdrop" onClick={() => !saving && setCreating(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="card-title">{t("cats.form.newTitle")}</div>
            {createError && <div className="error-box">{createError}</div>}
            <label className="field-label">{t("cats.form.slugHint")}</label>
            <input
              className="search-input"
              value={creating.slug}
              onChange={(e) => setCreating({ ...creating, slug: e.target.value })}
            />
            <label className="field-label">{t("cats.col.nameIt")}</label>
            <input
              className="search-input"
              value={creating.name_it}
              onChange={(e) => setCreating({ ...creating, name_it: e.target.value })}
            />
            <label className="field-label">{t("cats.col.nameEn")}</label>
            <input
              className="search-input"
              value={creating.name_en}
              onChange={(e) => setCreating({ ...creating, name_en: e.target.value })}
            />
            {EXTRA_LANGS.map((l) => (
              <div key={l.field}>
                <label className="field-label">{t(`cats.col.${l.key}`)}</label>
                <input
                  className="search-input"
                  value={creating[l.field]}
                  onChange={(e) => setCreating({ ...creating, [l.field]: e.target.value })}
                />
              </div>
            ))}
            <div className="detail-field-label">{t("cats.form.trHint")}</div>
            <label className="field-label">{t("cats.form.type")}</label>
            <select
              className="select-input"
              value={creating.category_type}
              onChange={(e) => setCreating({ ...creating, category_type: e.target.value })}
            >
              <option value="standard">{t("cats.type.standard")}</option>
              <option value="proximity">{t("cats.type.proximity")}</option>
              <option value="payment_service">{t("cats.type.paymentOption")}</option>
            </select>
            <label className="field-label">{t("cats.form.icon")}</label>
            <input
              className="search-input"
              value={creating.icon}
              onChange={(e) => setCreating({ ...creating, icon: e.target.value })}
            />
            <label className="field-label">{t("cats.form.order")}</label>
            <input
              className="search-input"
              type="number"
              value={creating.sort_order}
              onChange={(e) => setCreating({ ...creating, sort_order: Number(e.target.value) })}
            />
            <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={creating.requires_kyc}
                onChange={(e) => setCreating({ ...creating, requires_kyc: e.target.checked })}
              />
              {t("cats.form.kyc")}
            </label>
            <div className="row-actions" style={{ marginTop: 14, justifyContent: "flex-end" }}>
              <button className="btn btn-sm" disabled={saving} onClick={() => setCreating(null)}>
                {t("common.cancel")}
              </button>
              <button className="btn btn-accent btn-sm" disabled={saving} onClick={handleCreate}>
                {saving ? t("common.creating") : t("common.create")}
              </button>
            </div>
          </div>
        </div>
      )}

      {showMestieri && <MestieriManager onClose={() => setShowMestieri(false)} />}

      {editingQuestions && (
        <QuestionsEditor
          categoryId={editingQuestions.id}
          categoryLabel={editingQuestions.name_it}
          initialQuestions={editingQuestions.questions || []}
          onClose={() => setEditingQuestions(null)}
          onSaved={(qs) =>
            setRows((prev) => (prev ? prev.map((r) => (r.id === editingQuestions.id ? { ...r, questions: qs } : r)) : prev))
          }
        />
      )}
    </div>
  );
}
