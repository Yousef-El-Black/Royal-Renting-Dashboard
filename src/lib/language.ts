export type Lang = "ar" | "en";

const KEY = "royal-rent-language";

export const currentLanguage = (): Lang =>
  localStorage.getItem(KEY) === "en" ? "en" : "ar";

export const applyLanguage = (lang: Lang) => {
  localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
};
