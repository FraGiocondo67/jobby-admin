/**
 * i18n del pannello admin (Blocco 20d): stesso schema di jobby-web
 * (web/lib/i18n): lingue IT (default), EN, DE, FR, RU; namespace in formato
 * compatto (lib/i18n/ns/*, una tupla [it,en,de,fr,ru] per voce); lingua nel
 * cookie `jobby_lang` + users.preferred_lang dell'account.
 */
import { LANGS, DEFAULT_LANG, type Lang } from "./langs";
import { NAMESPACES } from "./ns";
import { pickLang } from "./tree";

export { LANGS, DEFAULT_LANG };
export type { Lang };
export const LANG_COOKIE = "jobby_lang";

export const LANG_NAMES: Record<Lang, string> = {
  it: "Italiano",
  en: "English",
  de: "Deutsch",
  fr: "Français",
  ru: "Русский",
};

export const MESSAGES = Object.fromEntries(
  LANGS.map((l) => [l, Object.fromEntries(Object.entries(NAMESPACES).map(([k, tree]) => [k, pickLang(tree, l)]))])
) as unknown as Record<Lang, Record<string, unknown>>;

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGS as readonly string[]).includes(v);
}

export type Vars = Record<string, string | number>;

function lookup(dict: unknown, key: string): string | undefined {
  let cur: unknown = dict;
  for (const part of key.split(".")) {
    if (cur && typeof cur === "object" && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === "string" ? cur : undefined;
}

/** Traduce `key` nella lingua data, con fallback all'italiano e poi alla chiave. */
export function translate(lang: Lang, key: string, vars?: Vars): string {
  const raw = lookup(MESSAGES[lang], key) ?? lookup(MESSAGES.it, key) ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
}

// Lingua corrente per codice fuori dai componenti (lib/*.ts): impostata in
// modo sincrono da LanguageProvider a ogni render.
let runtimeLang: Lang = DEFAULT_LANG;

export function setRuntimeLang(l: Lang) {
  runtimeLang = l;
}

export function tt(key: string, vars?: Vars): string {
  return translate(runtimeLang, key, vars);
}

/** Etichetta tradotta se la chiave esiste, altrimenti `fallback` (es. valori
 * grezzi del backend come stati o ruoli non previsti). */
export function ttOr(key: string, fallback: string, vars?: Vars): string {
  const v = lookup(MESSAGES[runtimeLang], key) ?? lookup(MESSAGES.it, key);
  return v === undefined ? fallback : translate(runtimeLang, key, vars);
}

const LOCALE_TAG: Record<Lang, string> = { it: "it-IT", en: "en-GB", de: "de-DE", fr: "fr-FR", ru: "ru-RU" };

/** Tag BCP 47 per toLocaleString/Intl nella lingua corrente. */
export function localeTag(): string {
  return LOCALE_TAG[runtimeLang];
}
