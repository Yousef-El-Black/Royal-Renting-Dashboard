import type { Lang } from "./language";

const ZONE = "Africa/Cairo";
const DAY_MS = 86_400_000;

// Singular, two, a few (3 to 10) and many, as Arabic counts.
const UNITS = {
  night: {
    en: ["night", "nights"],
    ar: ["ليلة واحدة", "ليلتان", "ليالٍ", "ليلة"],
  },
  day: { en: ["day", "days"], ar: ["يوم واحد", "يومان", "أيام", "يومًا"] },
  hour: {
    en: ["hour", "hours"],
    ar: ["ساعة واحدة", "ساعتان", "ساعات", "ساعة"],
  },
  minute: {
    en: ["minute", "minutes"],
    ar: ["دقيقة واحدة", "دقيقتان", "دقائق", "دقيقة"],
  },
  month: { en: ["month", "months"], ar: ["شهر واحد", "شهران", "أشهر", "شهرًا"] },
  second: {
    en: ["second", "seconds"],
    ar: ["ثانية واحدة", "ثانيتان", "ثوانٍ", "ثانية"],
  },
  guest: { en: ["guest", "guests"], ar: ["ضيف واحد", "ضيفان", "ضيوف", "ضيفًا"] },
  apartment: {
    en: ["apartment", "apartments"],
    ar: ["شقة واحدة", "شقتان", "شقق", "شقة"],
  },
  car: {
    en: ["car", "cars"],
    ar: ["سيارة واحدة", "سيارتان", "سيارات", "سيارة"],
  },
  booking: {
    en: ["booking", "bookings"],
    ar: ["حجز واحد", "حجزان", "حجوزات", "حجزًا"],
  },
  review: {
    en: ["review", "reviews"],
    ar: ["تقييم واحد", "تقييمان", "تقييمات", "تقييمًا"],
  },
  request: {
    en: ["request", "requests"],
    ar: ["طلب واحد", "طلبان", "طلبات", "طلبًا"],
  },
  document: {
    en: ["document", "documents"],
    ar: ["مستند واحد", "مستندان", "مستندات", "مستندًا"],
  },
  member: {
    en: ["member", "members"],
    ar: ["عضو واحد", "عضوان", "أعضاء", "عضوًا"],
  },
  account: {
    en: ["account", "accounts"],
    ar: ["حساب واحد", "حسابان", "حسابات", "حسابًا"],
  },
  seat: { en: ["seat", "seats"], ar: ["راكب واحد", "راكبان", "ركاب", "راكبًا"] },
  amenity: {
    en: ["amenity", "amenities"],
    ar: ["ميزة واحدة", "ميزتان", "ميزات", "ميزة"],
  },
  text: { en: ["text", "texts"], ar: ["نص واحد", "نصان", "نصوص", "نصًا"] },
  refund: {
    en: ["refund", "refunds"],
    ar: ["عملية واحدة", "عمليتان", "عمليات", "عملية"],
  },
} as const;

export type Unit = keyof typeof UNITS;

export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date());
export const cairoDay = (at: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date(at));
export const addDays = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
export const listDays = (from: string, to: string) =>
  Array.from({ length: Math.max(0, daysBetween(from, to)) }, (_, index) =>
    addDays(from, index),
  );

// "2026-12-24T19:00" on a clock in Cairo, as the moment it means.
export const cairoMoment = (local: string) => {
  const guess = new Date(`${local}:00Z`);
  const shown = new Date(
    `${new Intl.DateTimeFormat("sv-SE", {
      timeZone: ZONE,
      dateStyle: "short",
      timeStyle: "medium",
    })
      .format(guess)
      .replace(" ", "T")}Z`,
  );
  return new Date(2 * guess.getTime() - shown.getTime()).toISOString();
};
export const cairoLocal = (at: string) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: ZONE,
    dateStyle: "short",
    timeStyle: "short",
  })
    .format(new Date(at))
    .replace(" ", "T");

export const createFormat = (lang: Lang) => {
  const locale = lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  const date = (options: Intl.DateTimeFormatOptions, timeZone = "UTC") =>
    new Intl.DateTimeFormat(locale, { timeZone, ...options });
  const short = date({ day: "numeric", month: "short" });
  const shortYear = date({ day: "numeric", month: "short", year: "numeric" });
  const long = date({
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const weekday = date({ weekday: "short", day: "numeric", month: "short" });
  const month = date({ month: "short" });
  const monthYear = date({ month: "long", year: "numeric" });
  const clock = new Intl.DateTimeFormat(
    lang === "ar" ? "ar-EG-u-nu-latn" : "en-US",
    { hour: "numeric", minute: "2-digit", timeZone: "UTC" },
  );
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const numbers = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

  const utc = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00Z`);
  const number = (value: number) => numbers.format(value);
  // The year only shows when it isn't this one.
  const day = (value: string) =>
    (value.slice(0, 4) === today().slice(0, 4) ? short : shortYear).format(
      utc(value),
    );
  const time = (value: string) =>
    clock.format(new Date(`2000-01-01T${value}:00Z`));
  const moment = (at: string) => {
    const [localDay, localTime] = cairoLocal(at).split("T");
    return `${day(localDay)}${lang === "ar" ? "، " : ", "}${time(localTime)}`;
  };

  return {
    number,
    day,
    time,
    moment,
    money: (amount: number) =>
      lang === "ar" ? `${number(amount)} ج.م` : `EGP ${number(amount)}`,
    // "24 – 27 Dec", or "30 Dec – 2 Jan".
    range: (from: string, to: string) =>
      from.slice(0, 7) === to.slice(0, 7)
        ? `${Number(from.slice(8, 10))} – ${day(to)}`
        : `${day(from)} – ${day(to)}`,
    longDay: (value: string) => long.format(utc(value)),
    weekDay: (value: string) => weekday.format(utc(value)),
    dayName: (value: string) => date({ weekday: "short" }).format(utc(value)),
    month: (value: string) => month.format(utc(`${value.slice(0, 7)}-01`)),
    monthYear: (value: string) =>
      monthYear.format(utc(`${value.slice(0, 7)}-01`)),
    ago: (at: string) => {
      const minutes = Math.round((Date.parse(at) - Date.now()) / 60_000);
      if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
      const hours = Math.round(minutes / 60);
      if (Math.abs(hours) < 24) return relative.format(hours, "hour");
      const days = Math.round(hours / 24);
      return Math.abs(days) < 7 ? relative.format(days, "day") : moment(at);
    },
    count: (value: number, unit: Unit) => {
      const words = UNITS[unit];
      if (lang === "en") {
        return `${number(value)} ${words.en[value === 1 ? 0 : 1]}`;
      }
      if (value === 1) return words.ar[0];
      if (value === 2) return words.ar[1];
      const rest = value % 100;
      const few = Number.isInteger(value) && rest >= 3 && rest <= 10;
      return `${number(value)} ${words.ar[few ? 2 : 3]}`;
    },
  };
};
