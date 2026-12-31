import type { Words } from "./i18n";
import type { Rules } from "./types";

export type RuleKey = keyof Rules;
export type RuleField = {
  key: RuleKey;
  name: Words;
  note?: Words;
  // How the box looks, and the unit it counts.
  type:
    | "time"
    | "switch"
    | "request"
    | "hours"
    | "nights"
    | "days"
    | "minutes"
    | "money"
    | "list";
  min?: number;
  max?: number;
};

const field = (
  key: RuleKey,
  type: RuleField["type"],
  en: string,
  ar: string,
  more: Partial<RuleField> = {},
): RuleField => ({ key, type, name: { en, ar }, ...more });

export const RULE_GROUPS: { title: Words; fields: RuleField[] }[] = [
  {
    title: { en: "Check-in and check-out", ar: "الوصول والمغادرة" },
    fields: [
      field("checkInTime", "time", "Check-in from", "الوصول من"),
      field("checkOutTime", "time", "Check-out before", "المغادرة قبل"),
      field("earlyCheckIn", "request", "Early check-in", "الوصول المبكر"),
      field("lateCheckOut", "request", "Late check-out", "المغادرة المتأخرة"),
      field(
        "guideHoursBefore",
        "hours",
        "Send check-in guide before",
        "إرسال دليل الوصول قبل",
        { max: 168 },
      ),
    ],
  },
  {
    title: { en: "Booking and payment", ar: "الحجز والدفع" },
    fields: [
      field("minStay", "nights", "Minimum stay", "أقل مدة إقامة", {
        min: 1,
        max: 365,
      }),
      field("maxStay", "nights", "Maximum stay", "أقصى مدة إقامة", {
        min: 1,
        max: 365,
      }),
      field(
        "maxDaysAhead",
        "days",
        "Furthest booking date",
        "أبعد موعد للحجز",
        { min: 1, max: 730 },
      ),
      field(
        "paymentMinutes",
        "minutes",
        "Time to complete payment",
        "مهلة إتمام الدفع",
        { min: 5, max: 10_080 },
      ),
      field("serviceFee", "money", "Service fee", "رسوم الخدمة", {
        max: 1_000_000,
      }),
    ],
  },
  {
    title: { en: "Cancellation and refunds", ar: "الإلغاء والاسترداد" },
    fields: [
      field(
        "freeCancelHours",
        "hours",
        "Free cancellation, apartments",
        "الإلغاء المجاني للشقق",
        { max: 720 },
      ),
      field(
        "lateCancelNights",
        "nights",
        "Charge after the deadline",
        "الخصم بعد المهلة",
        { max: 365 },
      ),
      field(
        "carFreeCancelHours",
        "hours",
        "Free cancellation, cars",
        "الإلغاء المجاني للسيارات",
        { max: 720 },
      ),
      field(
        "carLateCancelDays",
        "days",
        "Car charge after the deadline",
        "خصم السيارة بعد المهلة",
        { max: 365 },
      ),
      field(
        "refundDaysFrom",
        "days",
        "Refund time shown, from",
        "مدة رد المبلغ المعلنة، من",
        { max: 60 },
      ),
      field(
        "refundDaysTo",
        "days",
        "Refund time shown, to",
        "مدة رد المبلغ المعلنة، إلى",
        { min: 1, max: 60 },
      ),
      field(
        "autoRefund",
        "switch",
        "Refund automatically within the deadline",
        "رد المبلغ تلقائيًا داخل المهلة",
        {
          note: {
            en: "Otherwise it waits for your approval",
            ar: "وإلا ينتظر موافقتك",
          },
        },
      ),
    ],
  },
  {
    title: { en: "Changes and extensions", ar: "التعديل والتمديد" },
    fields: [
      field(
        "changeHours",
        "hours",
        "Latest time to change dates, before arrival",
        "آخر موعد لتغيير التواريخ قبل الوصول",
        { max: 720 },
      ),
      field(
        "extendUntilTime",
        "time",
        "Latest time to extend, on check-out day",
        "آخر موعد للتمديد يوم المغادرة",
      ),
      field(
        "autoApproveExtensions",
        "switch",
        "Auto-approve extensions",
        "الموافقة التلقائية على التمديد",
        {
          note: { en: "When the apartment is free", ar: "عند توفر الشقة" },
        },
      ),
    ],
  },
  {
    title: { en: "Cars", ar: "السيارات" },
    fields: [
      field("carMinDays", "days", "Minimum rental", "أقل مدة إيجار", {
        min: 1,
        max: 365,
      }),
      field(
        "driverDetailsHours",
        "hours",
        "Driver details sent before",
        "إرسال بيانات السائق قبل",
        { max: 168 },
      ),
      field(
        "airportFee",
        "money",
        "Airport delivery fee",
        "رسوم التوصيل للمطار",
        { max: 1_000_000 },
      ),
      field(
        "carHoursFrom",
        "time",
        "Pickup and drop-off, from",
        "الاستلام والتسليم من",
      ),
      field(
        "carHoursTo",
        "time",
        "Pickup and drop-off, until",
        "الاستلام والتسليم حتى",
      ),
    ],
  },
  {
    title: { en: "ID and reviews", ar: "الهوية والتقييمات" },
    fields: [
      field(
        "idReviewHours",
        "hours",
        "ID review time shown",
        "مدة مراجعة الهوية المعلنة",
        { min: 1, max: 72 },
      ),
      field(
        "requireId",
        "switch",
        "Require ID before the first stay",
        "طلب إثبات الهوية قبل أول إقامة",
        {
          note: { en: "Uploaded once per guest", ar: "يُرفع مرة واحدة لكل ضيف" },
        },
      ),
      field(
        "autoPublishReviews",
        "switch",
        "Auto-publish reviews of 4 stars and up",
        "نشر تقييمات 4 نجوم فأكثر تلقائيًا",
      ),
    ],
  },
  {
    title: { en: "Reminders and support", ar: "التذكيرات والدعم" },
    fields: [
      field(
        "arrivalReminderHours",
        "list",
        "Arrival reminders, hours before",
        "تذكير الوصول قبل الموعد بالساعات",
        {
          note: {
            en: "Up to 5, such as 24, 3",
            ar: "حتى 5 تذكيرات، مثل 24, 3",
          },
        },
      ),
      field(
        "checkoutReminderTime",
        "time",
        "Check-out reminder, on the day",
        "تذكير المغادرة يوم الخروج",
      ),
      field(
        "reviewRequestDays",
        "days",
        "Review request after check-out",
        "طلب التقييم بعد المغادرة",
        { max: 30 },
      ),
      field("supportFrom", "time", "Support hours, from", "ساعات الدعم من"),
      field("supportTo", "time", "Support hours, until", "ساعات الدعم حتى"),
    ],
  },
];
export const RULE_FIELDS = new Map(
  RULE_GROUPS.flatMap(({ fields }) => fields).map((item) => [item.key, item]),
);
