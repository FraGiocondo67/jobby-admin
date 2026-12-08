"use client";

import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { useT } from "@/lib/LanguageContext";
import { localeTag, ttOr } from "@/lib/i18n";
import UserDetail from "@/components/UserDetail";

type AdminUserRow = {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  status: string;
  preferred_lang: string | null;
  is_email_verified: boolean;
  created_at: string;
  last_login_at: string | null;
  client_trust_score: number | null;
  provider_trust_score: number | null;
};

const STATUS_TABS: { value: string; key: string }[] = [
  { value: "", key: "tabAll" },
  { value: "active", key: "tabActive" },
  { value: "pending", key: "tabPending" },
  { value: "suspended", key: "tabSuspended" },
  { value: "rejected", key: "tabRejected" },
  { value: "deleted", key: "tabDeleted" },
];

const STATUS_BADGE: Record<string, string> = {
  active: "badge-green",
  pending: "badge-amber",
  suspended: "badge-red",
  rejected: "badge-red",
  deleted: "badge-gray",
};

const PAGE_SIZE = 50;

/** Elenco generale utenti: GET /admin/users (routers/admin_users.py, Blocco 8).
 * La ricerca testuale (q) è fatta lato Python nel backend su un batch più
 * ampio (fino a 1000 righe) — non è un vero full-text su tutta la tabella,
 * coerente con quanto documentato nel router. Le azioni di stato sono
 * limitate a active/suspended/rejected, come impone il backend. */
export default function UsersTable() {
  const t = useT();
  const [rows, setRows] = useState<AdminUserRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [offset, setOffset] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setQ(qInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [qInput]);

  useEffect(() => {
    setOffset(0);
  }, [status, role, q]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, role, q, offset]);

  async function load() {
    setError(null);
    try {
      const params = new URLSearchParams();
      if (role) params.set("role", role);
      if (status) params.set("status", status);
      if (q) params.set("q", q);
      params.set("limit", String(PAGE_SIZE));
      params.set("offset", String(offset));
      const data = await apiFetch<{ users: AdminUserRow[]; count: number }>(`/api/admin/users?${params.toString()}`);
      setRows(data.users);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("common.err.load"));
    }
  }

  async function handleStatusChange(userId: string, newStatus: "active" | "suspended" | "rejected") {
    setBusyId(userId);
    try {
      await apiFetch(`/api/admin/users/${userId}/status`, { method: "POST", body: { status: newStatus } });
      setRows((prev) => (prev ? prev.map((r) => (r.id === userId ? { ...r, status: newStatus } : r)) : prev));
    } catch (e) {
      alert(e instanceof ApiError ? e.message : t("common.err.action"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="card">
      <div className="card-title">{t("users.list.title")}</div>
      <div className="card-desc">{t("users.list.desc")}</div>

      <div className="tabs">
        {STATUS_TABS.map((tab) => (
          <button key={tab.value} className={`tab${status === tab.value ? " active" : ""}`} onClick={() => setStatus(tab.value)}>
            {t(`users.list.${tab.key}`)}
          </button>
        ))}
      </div>

      <div className="filters-bar">
        <input
          className="search-input"
          placeholder={t("users.list.search")}
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
        />
        <select className="select-input" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">{t("users.list.allRoles")}</option>
          <option value="client">{t("users.role.client")}</option>
          <option value="provider">{t("users.role.provider")}</option>
          <option value="both">{t("users.role.both")}</option>
          <option value="admin">{t("users.role.admin")}</option>
        </select>
      </div>

      {error && <div className="error-box">{error}</div>}
      {rows === null && !error && <div className="empty-state">{t("common.loading")}</div>}
      {rows !== null && rows.length === 0 && <div className="empty-state">{t("users.list.empty")}</div>}

      {rows !== null && rows.length > 0 && (
        <>
          <table>
            <thead>
              <tr>
                <th>{t("users.list.colName")}</th>
                <th>{t("users.list.colEmail")}</th>
                <th>{t("users.list.colPhone")}</th>
                <th>{t("users.list.colRole")}</th>
                <th>{t("users.list.colStatus")}</th>
                <th>{t("users.list.colTrust")}</th>
                <th>{t("users.list.colLastLogin")}</th>
                <th>{t("users.list.colCreated")}</th>
                <th>{t("users.list.colActions")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>{u.full_name || "—"}</td>
                  <td>
                    {u.email}
                    {!u.is_email_verified && (
                      <div>
                        <span className="badge badge-amber">{t("users.list.unverified")}</span>
                      </div>
                    )}
                  </td>
                  <td>{u.phone || "—"}</td>
                  <td>
                    <span className="badge badge-gray">{ttOr(`users.role.${u.role}`, u.role)}</span>
                  </td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[u.status] || "badge-gray"}`}>{ttOr(`users.status.${u.status}`, u.status)}</span>
                  </td>
                  <td>{u.provider_trust_score ?? u.client_trust_score ?? "—"}</td>
                  <td>{u.last_login_at ? new Date(u.last_login_at).toLocaleString(localeTag()) : "—"}</td>
                  <td>{new Date(u.created_at).toLocaleDateString(localeTag())}</td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-sm" onClick={() => setDetailId(u.id)}>
                        {t("users.list.detail")}
                      </button>
                      {u.status !== "active" && (
                        <button
                          className="btn btn-accent btn-sm"
                          disabled={busyId === u.id}
                          onClick={() => handleStatusChange(u.id, "active")}
                        >
                          {t("common.activate")}
                        </button>
                      )}
                      {u.status !== "suspended" && (
                        <button
                          className="btn btn-sm"
                          disabled={busyId === u.id}
                          onClick={() => handleStatusChange(u.id, "suspended")}
                        >
                          {t("users.list.suspend")}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
            <button className="btn btn-sm" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}>
              {t("common.prev")}
            </button>
            <button className="btn btn-sm" disabled={rows.length < PAGE_SIZE} onClick={() => setOffset((o) => o + PAGE_SIZE)}>
              {t("common.next")}
            </button>
          </div>
        </>
      )}

      {detailId && <UserDetail userId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
