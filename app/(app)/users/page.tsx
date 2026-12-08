"use client";

import PendingQueue from "@/components/PendingQueue";
import UsersTable from "@/components/UsersTable";
import { useT } from "@/lib/LanguageContext";

export default function UsersPage() {
  const t = useT();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("users.page.title")}</h1>
          <div className="page-subtitle">{t("users.page.sub")}</div>
        </div>
      </div>

      <PendingQueue />
      <UsersTable />
    </div>
  );
}
