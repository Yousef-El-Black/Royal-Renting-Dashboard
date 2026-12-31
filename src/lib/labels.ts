import type { Words } from "./i18n";
import type {
  BlockReason,
  BookingStage,
  CarStage,
  Change,
  FaqSection,
  IdStatus,
  PaymentMethod,
  Permission,
  Room,
  Transaction,
} from "./types";

export type Tone = "success" | "warning" | "info" | "danger" | "neutral";
type Status = Words & { tone: Tone };

const status = (en: string, ar: string, tone: Tone): Status => ({
  en,
  ar,
  tone,
});
const words = (en: string, ar: string): Words => ({ en, ar });

export const BOOKING_STAGES: Record<BookingStage, Status> = {
  awaiting_payment: status("Awaiting payment", "بانتظار الدفع", "warning"),
  confirmed: status("Confirmed and paid", "مؤكد ومدفوع", "success"),
  arrives_today: status("Arrives today", "يصل اليوم", "info"),
  staying: status("Staying now", "مقيم حاليًا", "info"),
  departs_today: status("Departs today", "يغادر اليوم", "info"),
  completed: status("Completed", "مكتمل", "neutral"),
  cancelled: status("Cancelled", "ملغي", "danger"),
  expired: status("Not paid in time", "انتهت مهلة الدفع", "neutral"),
};
export const OPEN_CHANGES: Record<Change["type"], Status> = {
  extend: status("Change request", "طلب تعديل", "warning"),
  dates: status("Change request", "طلب تعديل", "warning"),
  cancel: status("Cancelling", "طلب إلغاء", "danger"),
};
export const CHANGE_TYPES: Record<Change["type"], Status> = {
  extend: status("Extension", "تمديد", "info"),
  dates: status("Date change", "تغيير تواريخ", "info"),
  cancel: status("Cancel", "إلغاء", "danger"),
};
export const CHANGE_STATUSES: Record<Change["status"], Status> = {
  pending: status("Pending", "قيد الانتظار", "warning"),
  awaiting_payment: status(
    "Approved, awaiting payment",
    "تمت الموافقة، بانتظار الدفع",
    "warning",
  ),
  applied: status("Approved", "تمت الموافقة", "success"),
  declined: status("Declined", "مرفوض", "danger"),
  expired: status("Expired", "انتهت المهلة", "neutral"),
};
export const CAR_STAGES: Record<CarStage, Status> = {
  awaiting_payment: status("Awaiting payment", "بانتظار الدفع", "warning"),
  needs_driver: status("Needs driver", "بانتظار سائق", "warning"),
  confirmed: status("Confirmed", "مؤكد", "success"),
  in_progress: status("In progress", "جارية الآن", "info"),
  completed: status("Completed", "مكتمل", "neutral"),
  cancelled: status("Cancelled", "ملغي", "danger"),
  expired: status("Not paid in time", "انتهت مهلة الدفع", "neutral"),
};
export const ID_STATUSES: Record<IdStatus, Status> = {
  accepted: status("Verified", "موثّقة", "success"),
  pending: status("To review", "للمراجعة", "warning"),
  declined: status("Declined", "مرفوضة", "danger"),
  not_uploaded: status("Not uploaded", "لم تُرفع", "neutral"),
};
export const TRANSACTION_STATUSES: Record<Transaction["status"], Status> = {
  successful: status("Successful", "ناجحة", "success"),
  pending: status("Pending", "معلّقة", "warning"),
  refund_pending: status(
    "Refund to send",
    "استرداد بانتظار التحويل",
    "warning",
  ),
  refunded: status("Refunded", "مستردة", "neutral"),
};
export const PAYMENT_METHODS: Record<PaymentMethod, Words> = {
  card: words("Bank card", "بطاقة بنكية"),
  wallet: words("Mobile wallet", "محفظة إلكترونية"),
  cash: words("Cash", "نقدًا"),
  bank_transfer: words("Bank transfer", "تحويل بنكي"),
  instapay: words("InstaPay", "إنستاباي"),
};
export const BLOCK_REASONS: Record<BlockReason, Words> = {
  maintenance: words("Maintenance", "صيانة"),
  website_booking: words("Website booking", "حجز من الموقع"),
  owner_stay: words("Owner's stay", "إقامة المالك"),
  other: words("Other", "سبب آخر"),
};
export const CAR_BLOCK_REASONS = {
  maintenance: words("Maintenance", "صيانة"),
  outside_booking: words("Booking outside the app", "حجز من خارج التطبيق"),
  other: words("Other", "سبب آخر"),
};
export const ROOMS: Record<Room, Words> = {
  living_room: words("Living room", "غرفة المعيشة"),
  bedroom: words("Bedroom", "غرفة نوم"),
  kitchen: words("Kitchen", "المطبخ"),
  bathroom: words("Bathroom", "الحمام"),
  other: words("Other", "أخرى"),
};
export const ID_TYPES = {
  national_id: words("National ID card", "بطاقة الرقم القومي"),
  passport: words("Passport", "جواز السفر"),
};

// What happened to a booking, in the order the server records it.
export const ACTIVITIES: Record<string, Words> = {
  created: words("Booking created", "تم إنشاء الحجز"),
  expired: words("Payment time ended", "انتهت مهلة الدفع"),
  payment_received: words("Payment received", "تم استلام الدفع"),
  confirmed: words(
    "Booking confirmed and guest notified",
    "تم تأكيد الحجز وإرسال إشعار إلى الضيف",
  ),
  cancelled: words("Booking cancelled", "تم إلغاء الحجز"),
  refund_sent: words("Refund sent", "تم تحويل المبلغ المسترد"),
  extend_requested: words("Extension requested", "طُلب تمديد الإقامة"),
  dates_requested: words("New dates requested", "طُلب تغيير التواريخ"),
  cancel_requested: words("Guest asked to cancel", "طلب الضيف إلغاء الحجز"),
  extend_applied: words("Stay extended", "تم تمديد الإقامة"),
  dates_applied: words("Dates changed", "تم تغيير التواريخ"),
  guests_changed: words("Number of guests changed", "تم تغيير عدد الضيوف"),
  door_code_changed: words("New door code", "تم تغيير رمز الباب"),
  guide_sent: words("Check-in guide sent", "تم إرسال دليل الوصول"),
  driver_assigned: words("Driver assigned", "تم تعيين السائق"),
  driver_details_sent: words("Driver details sent", "تم إرسال بيانات السائق"),
  cancel_declined: words("Cancellation declined", "رُفض طلب الإلغاء"),
};

export const PERMISSIONS: Record<Permission, Words> = {
  "bookings:manage": words("View and edit bookings", "عرض الحجوزات وتعديلها"),
  "refunds:approve": words(
    "Approve cancellations and refunds",
    "الموافقة على الإلغاء والاسترداد",
  ),
  "doorCodes:create": words("Create door codes", "إنشاء رموز الأبواب"),
  "ids:review": words("Review ID documents", "مراجعة إثبات الهوية"),
  "payments:view": words("View and export payments", "عرض المدفوعات وتصديرها"),
  "listings:edit": words(
    "Edit apartments, cars and prices",
    "تعديل الشقق والسيارات والأسعار",
  ),
  "content:edit": words(
    "Edit app screens and notifications",
    "تعديل شاشات التطبيق والإشعارات",
  ),
  "settings:manage": words(
    "Change app settings and team",
    "تغيير إعدادات التطبيق والفريق",
  ),
};
export const ROLES: Record<string, Words> = {
  system_admin: words("System admin", "مدير النظام"),
  bookings_manager: words("Bookings manager", "مسؤول الحجوزات"),
  accountant: words("Accountant", "محاسب"),
  content_manager: words("Content manager", "مسؤول المحتوى"),
};

export const FAQ_SECTIONS: Record<FaqSection, Words> = {
  booking: words("Booking", "الحجز"),
  payment: words("Payment", "الدفع"),
  check_in: words("Check-in", "الوصول"),
  cars: words("Cars", "السيارات"),
  account: words("Account", "الحساب"),
};
export const LIKED: Record<string, Words> = {
  cleanliness: words("Cleanliness", "النظافة"),
  location: words("Location", "الموقع"),
  quietness: words("Quietness", "الهدوء"),
  communication: words("Communication", "التواصل"),
  appliances: words("Appliances", "الأجهزة"),
};
export const TEXT_SECTIONS: Record<string, Words> = {
  welcome: words("Welcome and sign-in", "الترحيب وتسجيل الدخول"),
  home: words("Home and search", "الرئيسية والبحث"),
  apartment: words("Apartment page", "صفحة الشقة"),
  booking: words("Booking and payment", "الحجز والدفع"),
  stays: words("Bookings and check-in", "حجوزاتي ودليل الوصول"),
  cars: words("Cars", "السيارات"),
  account: words("Account and settings", "حسابي والإعدادات"),
  errors: words("Errors and empty screens", "رسائل الخطأ والشاشات الفارغة"),
  buttons: words("Common buttons", "الأزرار العامة"),
};

// The automatic messages, in the words of the design.
export const MESSAGES: Record<string, Words> = {
  sign_in_code: words("Sign-in code", "رمز تسجيل الدخول"),
  booking_confirmed: words("Booking confirmation", "تأكيد الحجز"),
  car_confirmed: words("Car confirmation", "تأكيد حجز السيارة"),
  payment_received: words("Payment receipt", "إيصال الدفع"),
  change_to_pay: words("Change to pay for", "تعديل بانتظار الدفع"),
  change_applied: words("Change confirmed", "تأكيد التعديل"),
  request_declined: words("Request declined", "رفض الطلب"),
  booking_cancelled: words(
    "Cancellation and refund",
    "تأكيد الإلغاء والاسترداد",
  ),
  guide_ready: words("Check-in guide", "دليل الوصول"),
  arrival_reminder: words("Arrival reminder", "تذكير الوصول"),
  driver_details: words("Driver details", "بيانات السائق"),
  checkout_reminder: words("Check-out reminder", "تذكير بموعد المغادرة"),
  rate_stay: words("Rate your stay", "قيّم إقامتك"),
  finish_booking: words("Finish your booking", "أكمل حجزك"),
  id_accepted: words("ID accepted", "قبول الهوية"),
  id_declined: words("ID declined", "رفض الهوية"),
};
// Shown inside the braces. The server knows them by their English names.
export const VARIABLES: Record<string, string> = {
  "Guest name": "اسم الضيف",
  "Booking no.": "رقم الحجز",
  Apartment: "اسم الشقة",
  Car: "السيارة",
  "Check-in date": "تاريخ الوصول",
  "Check-in time": "وقت الوصول",
  "Check-out date": "تاريخ المغادرة",
  "Check-out time": "وقت المغادرة",
  "Pick-up time": "موعد الاستلام",
  "Drop-off time": "موعد التسليم",
  Driver: "السائق",
  Amount: "المبلغ",
  Reason: "السبب",
  "Pay until": "مهلة الدفع",
  Code: "الرمز",
};
