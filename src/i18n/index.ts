import { useSyncExternalStore } from "react";
import { LANGS } from "../../shared/api.ts";
import type { Lang } from "../../shared/api.ts";
import { en } from "./en.ts";
import { fr } from "./fr.ts";
import { zh } from "./zh.ts";

const STRINGS = { fr, en, zh };
export const LANG_NAMES: Record<Lang, string> = { fr: "Français", en: "English", zh: "中文" };
export const LOCALES: Record<Lang, string> = { fr: "fr-FR", en: "en-GB", zh: "zh-CN" };

const KEY = "lang";
const known = (tag: string | null) => LANGS.find((l) => tag?.toLowerCase().startsWith(l));

// storage can be blocked: the choice then lasts until reload
function stored() {
  try {
    return known(localStorage.getItem(KEY));
  } catch {
    return undefined;
  }
}

let lang: Lang = stored() ?? navigator.languages.map(known).find((l) => l) ?? "fr";
document.documentElement.lang = LOCALES[lang];
const listeners = new Set<() => void>();

export function setLang(next: Lang) {
  lang = next;
  document.documentElement.lang = LOCALES[lang];
  try {
    localStorage.setItem(KEY, lang);
  } catch {}
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useLang = () => useSyncExternalStore(subscribe, () => lang);
export const useStrings = () => STRINGS[useLang()];
// outside components
export const strings = () => STRINGS[lang];
