"use client";

import FeeSettings from "@/components/FeeSettings";
import VerticalFees from "@/components/VerticalFees";
import { useT } from "@/lib/LanguageContext";

export default function FeesPage() {
  const t = useT();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("fees.page.title")}</h1>
          <div className="page-subtitle">{t("fees.page.sub")}</div>
        </div>
      </div>

      <VerticalFees />
      <div style={{ marginTop: 20 }}>
        <FeeSettings />
      </div>
    </div>
  );
}
