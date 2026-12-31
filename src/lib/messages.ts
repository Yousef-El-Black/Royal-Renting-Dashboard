import type { useI18n } from "./i18n";
import { VARIABLES } from "./labels";
import type { Message, Rules } from "./types";

type I18n = ReturnType<typeof useI18n>;

// When each automatic message goes out. Some follow "Times and rules".
export const sentWhen = (
  key: string,
  { t, count, time }: I18n,
  rules?: Rules,
) => {
  const before = (hours = 0) => count(hours, "hour");
  switch (key) {
    case "sign_in_code":
      return t("On request", "فور الطلب");
    case "booking_confirmed":
    case "car_confirmed":
    case "payment_received":
      return t("Right after payment", "بعد نجاح الدفع مباشرة");
    case "change_to_pay":
      return t(
        "When a change with a difference is approved",
        "عند الموافقة على تعديل له فرق سعر",
      );
    case "change_applied":
      return t("When a change is done", "عند تنفيذ التعديل");
    case "request_declined":
      return t("When a request is declined", "عند رفض الطلب");
    case "booking_cancelled":
      return t("After cancelling", "بعد الإلغاء");
    case "guide_ready":
      return t(
        `${before(rules?.guideHoursBefore)} before arrival`,
        `قبل الوصول بـ ${before(rules?.guideHoursBefore)}`,
      );
    case "arrival_reminder":
      return rules?.arrivalReminderHours.length
        ? t(
            `${rules.arrivalReminderHours.map(before).join(" and ")} before arrival`,
            `قبل الوصول بـ ${rules.arrivalReminderHours.map(before).join(" و")}`,
          )
        : t("Off in Times and rules", "متوقف من الأوقات والقواعد");
    case "driver_details":
      return t(
        `${before(rules?.driverDetailsHours)} before car pickup`,
        `قبل استلام السيارة بـ ${before(rules?.driverDetailsHours)}`,
      );
    case "checkout_reminder":
      return rules
        ? t(
            `Check-out day, ${time(rules.checkoutReminderTime)}`,
            `يوم المغادرة، ${time(rules.checkoutReminderTime)}`,
          )
        : "";
    case "rate_stay":
      return t(
        `${count(rules?.reviewRequestDays ?? 1, "day")} after check-out`,
        `بعد المغادرة بـ ${count(rules?.reviewRequestDays ?? 1, "day")}`,
      );
    case "finish_booking":
      return t(
        "After leaving checkout without paying",
        "بعد ترك صفحة الدفع من دون إتمام",
      );
    case "id_accepted":
    case "id_declined":
      return t("After the ID is reviewed", "بعد مراجعة الهوية");
    default:
      return "";
  }
};

const ARABIC = Object.entries(VARIABLES);

// Fields between braces read in Arabic on an Arabic dashboard. The server only
// knows their English names, so they change back on the way out.
export const showFields = (text: string, lang: string) =>
  lang === "ar"
    ? ARABIC.reduce(
        (result, [name, arabic]) =>
          result.replaceAll(`{${name}}`, `{${arabic}}`),
        text,
      )
    : text;
export const readFields = (text: string) =>
  ARABIC.reduce(
    (result, [name, arabic]) => result.replaceAll(`{${arabic}}`, `{${name}}`),
    text,
  );

export const fieldTokens = ({ variables }: Message, lang: string) =>
  variables.map((name) => {
    const label = lang === "ar" ? (VARIABLES[name] ?? name) : name;
    return { token: label, label };
  });
