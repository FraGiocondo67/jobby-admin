"use client";

/**
 * Lingua del pannello (Blocco 20d), come in jobby-web:
 * 1. scelta esplicita fatta in questa sessione dal selettore;
 * 2. users.preferred_lang dell'admin loggato (GET /api/auth/me, vedi AuthProvider);
 * 3. cookie `jobby_lang` (letto dal root layout lato server);
 * 4. italiano.
 * Al cambio: cookie subito e, se c'è una sessione, PATCH /api/profile
 * {preferred_lang} così la preferenza segue l'account.
 */
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { apiFetch } from "./api";
import { DEFAULT_LANG, LANG_COOKIE, type Lang, type Vars, isLang, setRuntimeLang, translate } from "./i18n";

type LanguageState = {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Chiamato una volta dopo il login con users.preferred_lang. */
  adoptAccountLang: (saved: unknown) => void;
  t: (key: string, vars?: Vars) => string;
};

const LanguageContext = createContext<LanguageState>({
  lang: DEFAULT_LANG,
  setLang: () => {},
  adoptAccountLang: () => {},
  t: (key, vars) => translate(DEFAULT_LANG, key, vars),
});

function savePreference(l: Lang) {
  apiFetch("/api/profile", { method: "PATCH", body: { preferred_lang: l } }).catch(() => {
    // non bloccante: la lingua resta comunque nel cookie
  });
}

export function LanguageProvider({ initialLang, children }: { initialLang: Lang; children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  setRuntimeLang(lang);
  const explicit = useRef(false);

  const apply = useCallback((l: Lang) => {
    setRuntimeLang(l);
    setLangState(l);
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
  }, []);

  const setLang = useCallback(
    (l: Lang) => {
      explicit.current = true;
      apply(l);
      savePreference(l);
    },
    [apply]
  );

  const adoptAccountLang = useCallback(
    (saved: unknown) => {
      if (explicit.current) {
        if (saved !== lang) savePreference(lang);
      } else if (isLang(saved)) {
        if (saved !== lang) apply(saved);
      } else if (lang !== DEFAULT_LANG) {
        savePreference(lang);
      }
    },
    [lang, apply]
  );

  const t = useCallback((key: string, vars?: Vars) => translate(lang, key, vars), [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, adoptAccountLang, t }}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

/** Scorciatoia: const t = useT(); t("users.page.title") */
export function useT() {
  return useContext(LanguageContext).t;
}
