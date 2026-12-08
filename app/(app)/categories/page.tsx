"use client";

import CategoriesTable from "@/components/CategoriesTable";
import { useT } from "@/lib/LanguageContext";

export default function Page() {
  const t = useT();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("cats.page.title")}</h1>
          <div className="page-subtitle">{t("cats.page.sub")}</div>
        </div>
      </div>

      <CategoriesTable />
    </div>
  );
}
