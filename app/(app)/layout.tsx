"use client";

import { AuthProvider, useAuth } from "@/lib/AuthProvider";
import Sidebar from "@/components/Sidebar";
import { useT } from "@/lib/LanguageContext";

function Shell({ children }: { children: React.ReactNode }) {
  const { loading, user, error } = useAuth();
  const t = useT();

  if (loading) {
    return <div className="full-screen-msg">{t("common.shell.checking")}</div>;
  }

  if (error && !user) {
    return (
      <div className="full-screen-msg" style={{ flexDirection: "column", gap: 10 }}>
        <div>{error}</div>
        <div style={{ fontSize: 12.5 }}>
          {t("common.shell.contactAdmin")}
        </div>
      </div>
    );
  }

  if (!user) {
    // AuthProvider sta reindirizzando a /login.
    return <div className="full-screen-msg">{t("common.shell.redirecting")}</div>;
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main">{children}</main>
    </div>
  );
}

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Shell>{children}</Shell>
    </AuthProvider>
  );
}
