"use client";

import DriverAuthPanel from "@/components/DriverAuthPanel";
import { useT } from "@/lib/LanguageContext";

export default function Page() {
  const t = useT();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("users.drv.title")}</h1>
          <div className="page-subtitle">{t("users.drv.sub")}</div>
        </div>
      </div>

      <DriverAuthPanel />
    </div>
  );
}
