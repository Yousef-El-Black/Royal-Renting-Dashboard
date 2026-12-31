import type { useAuth } from "../lib/auth";
import type { useI18n } from "../lib/i18n";
import type { Overview } from "../lib/types";

// What waits for the staff, for those who can do it.
export const needsAction = (
  { needsAction: work }: Overview,
  { t, moment }: ReturnType<typeof useI18n>,
  can: ReturnType<typeof useAuth>["can"],
) =>
  [
    {
      to: "/changes",
      title: t("Change and cancellation requests", "طلبات تعديل وإلغاء"),
      note: t("Waiting for approval", "بانتظار الموافقة"),
      count: work.changeRequests,
      show: can("bookings:manage", "refunds:approve"),
    },
    {
      to: "/car-bookings?tab=cancel_requested",
      title: t("Car cancellations", "طلبات إلغاء سيارات"),
      note: t("Waiting for approval", "بانتظار الموافقة"),
      count: work.carCancellations,
      show: can("bookings:manage", "refunds:approve"),
    },
    {
      to: "/id-review",
      title: t("ID documents", "إثبات هوية"),
      note: t("Waiting for review", "بانتظار المراجعة"),
      count: work.idDocuments,
      show: can("ids:review"),
    },
    {
      to: "/car-bookings?tab=needs_driver",
      title: t("Car booking without a driver", "حجز سيارة بدون سائق"),
      note: work.carsWithoutDriver.nextPickUpAt
        ? t(
            `Next pickup ${moment(work.carsWithoutDriver.nextPickUpAt)}`,
            `أقرب استلام ${moment(work.carsWithoutDriver.nextPickUpAt)}`,
          )
        : "",
      count: work.carsWithoutDriver.count,
      show: can("bookings:manage"),
    },
    {
      to: "/reviews",
      title: t("New reviews", "تقييمات جديدة"),
      note: t("Waiting to publish", "بانتظار النشر"),
      count: work.reviews,
      show: can("content:edit"),
    },
  ].filter(({ count, show }) => show && count > 0);
