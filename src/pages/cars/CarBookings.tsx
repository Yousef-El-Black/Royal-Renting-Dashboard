import { useState } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import { TextField } from "../../components/fields";
import { CardLines, Table } from "../../components/Table";
import {
  Empty,
  Load,
  Ltr,
  Notice,
  Pagination,
  Pills,
  StatusBadge,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { useAuth } from "../../lib/auth";
import { useGet } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { CAR_STAGES, OPEN_CHANGES } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import type { CarBooking, Page as List } from "../../lib/types";
import { DriverDialog } from "./DriverDialog";
import { NewCarBooking } from "./NewCarBooking";

type Answer = List<"bookings", CarBooking> & {
  needingDriver: number;
  cancelRequests: number;
};

export const carStatus = (booking: CarBooking) =>
  booking.status === "confirmed" && booking.cancelRequest?.status === "pending"
    ? OPEN_CHANGES.cancel
    : CAR_STAGES[booking.stage];

// The next trip without a driver, on top until someone takes it.
const NeedsDriver = () => {
  const { t, moment } = useI18n();
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  const { data } = useGet<Answer>("/car-bookings/manage", {
    tab: "needs_driver",
  });
  const next = data?.bookings[0];
  if (!next) return null;
  return (
    <>
      <Notice
        tone="warning"
        icon="car"
        title={
          <>
            {t("No driver assigned for", "لم يُعيَّن سائق لحجز")}{" "}
            <Ltr>{next.number}</Ltr>
          </>
        }
        action={
          can("bookings:manage") && (
            <Button variant="primary" small onClick={() => setOpen(true)}>
              {t("Assign driver", "تعيين سائق")}
            </Button>
          )
        }
      >
        {t(
          `Pickup ${moment(next.pickUpAt)}`,
          `الاستلام ${moment(next.pickUpAt)}`,
        )}
      </Notice>
      {open && <DriverDialog booking={next} onClose={() => setOpen(false)} />}
    </>
  );
};

const CarBookings = () => {
  const { t, number, money, count, moment } = useI18n();
  const { can } = useAuth();
  const [adding, setAdding] = useState(false);
  const { tab, q, page, set, setPage } = useListState({ tab: "all", q: "" });
  const query = useGet<Answer>("/car-bookings/manage", { tab, q, page });
  const driver = (row: CarBooking) =>
    row.service === "self_drive"
      ? t("Self-drive", "بدون سائق")
      : (row.driver?.name ?? t("Not assigned", "غير معيَّن"));
  const withCount = (text: string, value = 0) =>
    value ? `${text} (${number(value)})` : text;
  return (
    <Page
      title={t("Car bookings", "حجوزات السيارات")}
      subtitle={t(
        "Trips, drivers and pickup times",
        "الرحلات والسائقون ومواعيد الاستلام",
      )}
    >
      <NeedsDriver />
      <Toolbar>
        <Pills
          value={tab}
          onChange={(next) => set({ tab: next })}
          options={[
            { value: "all", label: t("All", "الكل") },
            {
              value: "needs_driver",
              label: withCount(
                t("Needs driver", "بانتظار سائق"),
                query.data?.needingDriver,
              ),
            },
            {
              value: "cancel_requested",
              label: withCount(
                t("Cancelling", "طلب إلغاء"),
                query.data?.cancelRequests,
              ),
            },
            {
              value: "awaiting_payment",
              label: t("Awaiting payment", "بانتظار الدفع"),
            },
            { value: "confirmed", label: t("Confirmed", "مؤكد") },
            { value: "in_progress", label: t("In progress", "جارية الآن") },
            { value: "completed", label: t("Completed", "مكتمل") },
            { value: "cancelled", label: t("Cancelled", "ملغي") },
          ]}
        />
        {can("bookings:manage") && (
          <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
            {t("New booking", "حجز جديد")}
          </Button>
        )}
      </Toolbar>
      <TextField
        label={t("Search", "بحث")}
        type="search"
        value={q}
        onChange={(next) => set({ q: next })}
        placeholder={t(
          "Booking no., guest or phone",
          "رقم الحجز أو الضيف أو الهاتف",
        )}
        className="lg:max-w-sm"
      />
      <Load query={query}>
        {({ bookings, total, pages }) => (
          <div className="flex flex-col gap-4">
            <Table
              rows={bookings}
              id={(row) => row._id}
              href={(row) => `/car-bookings/${row._id}`}
              minWidth={960}
              columns={[
                {
                  title: t("Booking no.", "رقم الحجز"),
                  width: "96px",
                  cell: (row) => (
                    <Link
                      to={`/car-bookings/${row._id}`}
                      className="font-medium"
                    >
                      <Ltr>{row.number}</Ltr>
                    </Link>
                  ),
                },
                {
                  title: t("Guest", "الضيف"),
                  width: "1fr",
                  cell: (row) => row.guestName,
                },
                {
                  title: t("Car", "السيارة"),
                  width: "1.3fr",
                  cell: (row) => row.car.name,
                },
                {
                  title: t("Pickup", "الاستلام"),
                  width: "140px",
                  cell: (row) => moment(row.pickUpAt),
                },
                {
                  title: t("Duration", "المدة"),
                  width: "80px",
                  cell: (row) => count(row.days, "day"),
                },
                {
                  title: t("Total", "الإجمالي"),
                  width: "110px",
                  cell: (row) => (
                    <span className="font-medium">{money(row.total)}</span>
                  ),
                },
                {
                  title: t("Driver", "السائق"),
                  width: "1fr",
                  cell: driver,
                },
                {
                  title: t("Status", "الحالة"),
                  width: "130px",
                  cell: (row) => <StatusBadge status={carStatus(row)} />,
                },
              ]}
              card={(row) => (
                <CardLines
                  title={
                    <Link to={`/car-bookings/${row._id}`}>{row.guestName}</Link>
                  }
                  badge={<StatusBadge status={carStatus(row)} />}
                  line={`${row.car.name} · ${driver(row)}`}
                  start={`${moment(row.pickUpAt)} · ${count(row.days, "day")}`}
                  end={money(row.total)}
                  foot={<Ltr>{row.number}</Ltr>}
                />
              )}
              empty={
                <Empty>{t("No bookings match", "لا توجد حجوزات مطابقة")}</Empty>
              }
            />
            {total > 0 && (
              <Pagination
                {...{ page, pages, total }}
                shown={bookings.length}
                size={10}
                onChange={setPage}
              />
            )}
          </div>
        )}
      </Load>
      {adding && <NewCarBooking onClose={() => setAdding(false)} />}
    </Page>
  );
};

export default CarBookings;
