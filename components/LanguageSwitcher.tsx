"use client";

import { useLanguage } from "@/lib/LanguageContext";
import { LANGS, LANG_NAMES, type Lang } from "@/lib/i18n";

/** Selettore lingua (IT/EN/DE/FR/RU). `dark` per la sidebar scura. */
export default function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <label className={`lang-switcher${dark ? " dark" : ""}`}>
      <span aria-hidden>🌐</span>
      <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label={t("common.language")}>
        {LANGS.map((l) => (
          <option key={l} value={l}>
            {l.toUpperCase()} · {LANG_NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
