"use client";

import CasellariPanel from "@/components/CasellariPanel";
import { useT } from "@/lib/LanguageContext";

export default function Page() {
  const t = useT();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("users.cas.title")}</h1>
          <div className="page-subtitle">{t("users.cas.sub")}</div>
        </div>
      </div>

      <CasellariPanel />
    </div>
  );
}
