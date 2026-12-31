import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { applyLanguage, currentLanguage, type Lang } from "./language";
import { createFormat } from "./format";

export type Words = { en: string; ar: string };

const create = (lang: Lang, setLang: (lang: Lang) => void) => {
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  return {
    lang,
    setLang,
    t,
    // The text of a label from lib/labels.ts.
    label: (words: Words | undefined) => words?.[lang] ?? "",
    // The staff's language of a text that is saved in several.
    pick: (text?: Partial<Words> | null) =>
      text?.[lang] || text?.en || text?.ar || "",
    ...createFormat(lang),
  };
};

type I18n = ReturnType<typeof create>;
const I18nContext = createContext<I18n | null>(null);

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLang] = useState(currentLanguage);
  const value = useMemo(
    () =>
      create(lang, (next) => {
        applyLanguage(next);
        setLang(next);
      }),
    [lang],
  );
  return <I18nContext value={value}>{children}</I18nContext>;
};

export const useI18n = () => useContext(I18nContext)!;
