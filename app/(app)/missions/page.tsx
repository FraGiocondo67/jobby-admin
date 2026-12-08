"use client";

import MissionsTable from "@/components/MissionsTable";
import { useT } from "@/lib/LanguageContext";

export default function Page() {
  const t = useT();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("missions.page.title")}</h1>
          <div className="page-subtitle">{t("missions.page.sub")}</div>
        </div>
      </div>

      <MissionsTable />
    </div>
  );
}
