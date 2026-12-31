import type { IconName } from "../components/Icon";
import type { Words } from "../lib/i18n";
import type { Permission } from "../lib/types";

export type NavItem = {
  to: string;
  icon: IconName;
  label: Words;
  // One of these opens the page. Everyone sees a page without any.
  needs: Permission[];
};
export type NavGroup = { label: Words; items: NavItem[] };

const item = (
  to: string,
  icon: IconName,
  en: string,
  ar: string,
  ...needs: Permission[]
): NavItem => ({ to, icon, label: { en, ar }, needs });

export const NAVIGATION: NavGroup[] = [
  {
    label: { en: "Home", ar: "الرئيسية" },
    items: [item("/", "grid", "Overview", "نظرة عامة")],
  },
  {
    label: { en: "Bookings", ar: "الحجوزات" },
    items: [
      item(
        "/bookings",
        "calendar-check",
        "Apartment bookings",
        "حجوزات الشقق",
        "bookings:manage",
        "refunds:approve",
      ),
      item(
        "/changes",
        "refresh",
        "Changes and cancellations",
        "طلبات التعديل والإلغاء",
        "bookings:manage",
        "refunds:approve",
      ),
      item(
        "/calendar",
        "calendar",
        "Calendar",
        "التقويم والتوافر",
        "bookings:manage",
      ),
      item(
        "/car-bookings",
        "receipt",
        "Car bookings",
        "حجوزات السيارات",
        "bookings:manage",
        "refunds:approve",
      ),
    ],
  },
  {
    label: { en: "Listed in the app", ar: "المعروض في التطبيق" },
    items: [
      item("/apartments", "building", "Apartments", "الشقق", "listings:edit"),
      item(
        "/cars",
        "car",
        "Cars",
        "السيارات",
        "listings:edit",
        "bookings:manage",
      ),
    ],
  },
  {
    label: { en: "Guests", ar: "الضيوف" },
    items: [
      item(
        "/guests",
        "users",
        "Guest accounts",
        "حسابات الضيوف",
        "bookings:manage",
      ),
      item(
        "/id-review",
        "shield-check",
        "ID review",
        "مراجعة الهوية",
        "ids:review",
      ),
      item("/reviews", "star", "Reviews", "التقييمات", "content:edit"),
    ],
  },
  {
    label: { en: "Finance", ar: "الماليات" },
    items: [
      item(
        "/payments",
        "credit-card",
        "Payments and refunds",
        "المدفوعات والاسترداد",
        "payments:view",
      ),
      item("/reports", "chart", "Reports", "التقارير", "payments:view"),
    ],
  },
  {
    label: { en: "App control", ar: "التحكم في التطبيق" },
    items: [
      item(
        "/app-screens",
        "image",
        "App screens",
        "شاشات التطبيق",
        "content:edit",
      ),
      item("/app-texts", "edit", "App texts", "نصوص التطبيق", "content:edit"),
      item(
        "/rules",
        "clock",
        "Times and rules",
        "الأوقات والقواعد",
        "settings:manage",
      ),
      item(
        "/areas",
        "map-pin",
        "Areas and amenities",
        "المناطق والمميزات",
        "listings:edit",
        "content:edit",
      ),
      item(
        "/notifications",
        "bell",
        "Notifications",
        "الإشعارات",
        "content:edit",
      ),
      item(
        "/messages",
        "mail",
        "Email and WhatsApp",
        "رسائل البريد وواتساب",
        "content:edit",
      ),
      item(
        "/faq",
        "receipt",
        "FAQ and policies",
        "الأسئلة والسياسات",
        "content:edit",
      ),
      item(
        "/identity",
        "sparkles",
        "App identity",
        "هوية التطبيق",
        "content:edit",
      ),
      item(
        "/settings",
        "settings",
        "App settings",
        "إعدادات التطبيق",
        "settings:manage",
      ),
    ],
  },
  {
    label: { en: "Admin", ar: "الإدارة" },
    items: [
      item(
        "/team",
        "user-plus",
        "Team and permissions",
        "الفريق والصلاحيات",
        "settings:manage",
      ),
    ],
  },
];

export const findNavItem = (path: string) =>
  NAVIGATION.flatMap(({ items }) => items).find(({ to }) => to === path)!;
