"use client";

import DisputesTable from "@/components/DisputesTable";
import { useT } from "@/lib/LanguageContext";

export default function Page() {
  const t = useT();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("common.nav.disputes")}</h1>
          <div className="page-subtitle">{t("missions.disp.pageSub")}</div>
        </div>
      </div>

      <DisputesTable />
    </div>
  );
}
