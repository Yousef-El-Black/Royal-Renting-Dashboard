import { Link } from "react-router";
import { ButtonLink } from "../components/Button";
import { CardLines, Table } from "../components/Table";
import {
  Badge,
  Card,
  Empty,
  Kpi,
  KpiGrid,
  Load,
  Ltr,
  StatusBadge,
} from "../components/ui";
import { Page } from "../layout/Page";
import { needsAction } from "../layout/needsAction";
import { useAuth } from "../lib/auth";
import { useGet } from "../lib/data";
import { cairoDay, cairoLocal, today } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { BOOKING_STAGES, CAR_STAGES, OPEN_CHANGES } from "../lib/labels";
import type { Booking, Overview as Data } from "../lib/types";

const RevenueChart = ({
  months,
}: {
  months: { month: string; total: number }[];
}) => {
  const { t, month, number, money } = useI18n();
  const highest = Math.max(...months.map(({ total }) => total), 1);
  return (
    <Card
      title={t("Monthly revenue, EGP thousand", "الإيراد الشهري بالألف جنيه")}
      action={
        <span className="text-muted">{t("Last 6 months", "آخر 6 أشهر")}</span>
      }
      className="lg:col-span-2"
    >
      <div className="flex flex-1 items-end gap-3 lg:gap-5">
        {months.map((item, index) => (
          <div
            key={item.month}
            title={money(item.total)}
            className="flex min-w-0 flex-1 flex-col items-center gap-2"
          >
            <span className="text-caption font-medium">
              {number(item.total / 1000)}
            </span>
            <span
              className={`w-full rounded-sm ${
                index === months.length - 1 ? "bg-ink" : "bg-line-strong"
              }`}
              style={{ height: Math.max(4, (item.total / highest) * 170) }}
            />
            <span className="text-caption text-muted">{month(item.month)}</span>
          </div>
        ))}
      </div>
    </Card>
  );
};

const Day = ({
  title,
  list,
  leaving,
}: {
  title: string;
  list: Booking[];
  leaving?: boolean;
}) => {
  const { t, count, time } = useI18n();
  return (
    <Card title={title}>
      {list.map((booking) => (
        <Link
          key={booking._id}
          to={`/bookings/${booking._id}`}
          className="flex items-center justify-between gap-3 border-t border-line pt-3 first-of-type:border-t-0 first-of-type:pt-0"
        >
          <span className="min-w-0">
            <span className="block font-medium">{booking.guestName}</span>
            <span className="block text-caption text-muted">
              {booking.apartment.title} · {count(booking.nightCount, "night")}
            </span>
          </span>
          <span className="shrink-0">
            {time(leaving ? booking.checkOutTime : booking.checkInTime)}
          </span>
        </Link>
      ))}
      {!list.length && (
        <p className="text-muted">{t("No one today", "لا أحد اليوم")}</p>
      )}
    </Card>
  );
};

// Apartments and cars in one shape.
const toRow = (booking: NonNullable<Data["latestBookings"]>[number]) =>
  booking.type === "car"
    ? {
        id: booking._id,
        number: booking.number,
        guest: booking.guestName,
        unit: booking.car.name,
        from: cairoDay(booking.pickUpAt),
        to: cairoDay(booking.dropOffAt),
        total: booking.total,
        href: `/car-bookings/${booking._id}`,
        status:
          booking.cancelRequest?.status === "pending"
            ? OPEN_CHANGES.cancel
            : CAR_STAGES[booking.stage],
      }
    : {
        id: booking._id,
        number: booking.number,
        guest: booking.guestName,
        unit: booking.apartment.title,
        from: booking.checkIn,
        to: booking.checkOut,
        total: booking.total,
        href: `/bookings/${booking._id}`,
        status: booking.openChange
          ? OPEN_CHANGES[booking.openChange.type]
          : BOOKING_STAGES[booking.stage],
      };

const Latest = ({
  bookings,
}: {
  bookings: NonNullable<Data["latestBookings"]>;
}) => {
  const { t, range, money } = useI18n();
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-title font-semibold">
          {t("Latest bookings", "أحدث الحجوزات")}
        </h2>
        <ButtonLink to="/bookings" variant="text" icon="arrow-right">
          {t("View all", "عرض الكل")}
        </ButtonLink>
      </div>
      <Table
        rows={bookings.map(toRow)}
        id={(row) => row.id}
        href={(row) => row.href}
        columns={[
          {
            title: t("Booking no.", "رقم الحجز"),
            width: "110px",
            cell: (row) => (
              <Link to={row.href} className="font-medium">
                <Ltr>{row.number}</Ltr>
              </Link>
            ),
          },
          {
            title: t("Guest", "الضيف"),
            width: "1fr",
            cell: (row) => row.guest,
          },
          { title: t("Unit", "الوحدة"), width: "1fr", cell: (row) => row.unit },
          {
            title: t("Dates", "المواعيد"),
            width: "150px",
            cell: (row) => range(row.from, row.to),
          },
          {
            title: t("Total", "الإجمالي"),
            width: "110px",
            cell: (row) => (
              <span className="font-medium">{money(row.total)}</span>
            ),
          },
          {
            title: t("Status", "الحالة"),
            width: "150px",
            cell: (row) => <StatusBadge status={row.status} />,
          },
        ]}
        card={(row) => (
          <CardLines
            title={<Link to={row.href}>{row.guest}</Link>}
            badge={<StatusBadge status={row.status} />}
            line={row.unit}
            start={range(row.from, row.to)}
            end={money(row.total)}
            foot={<Ltr>{row.number}</Ltr>}
          />
        )}
        empty={<Empty>{t("No bookings yet", "لا توجد حجوزات بعد")}</Empty>}
      />
    </section>
  );
};

const Overview = () => {
  const i18n = useI18n();
  const { t, money, number, count, longDay } = i18n;
  const { staff, can } = useAuth();
  const query = useGet<Data>("/reports/overview");
  const morning =
    Number(cairoLocal(new Date().toISOString()).slice(11, 13)) < 12;
  return (
    <Page
      title={
        morning
          ? t(`Good morning, ${staff?.name}`, `صباح الخير، ${staff?.name}`)
          : t(`Good evening, ${staff?.name}`, `مساء الخير، ${staff?.name}`)
      }
      subtitle={`${longDay(today())} · ${t("Today in the app", "ملخص نشاط التطبيق اليوم")}`}
    >
      <Load query={query}>
        {(data) => {
          const tasks = needsAction(data, i18n, can);
          return (
            <>
              <KpiGrid>
                {data.revenue && (
                  <Kpi
                    icon="wallet"
                    label={t(
                      "App revenue this month",
                      "إيراد التطبيق هذا الشهر",
                    )}
                    value={money(data.revenue.total)}
                    note={t(
                      `Apartments ${number(data.revenue.apartments)} · Cars ${number(data.revenue.cars)}`,
                      `الشقق ${number(data.revenue.apartments)} · السيارات ${number(data.revenue.cars)}`,
                    )}
                  />
                )}
                <Kpi
                  icon="calendar-check"
                  label={t("Bookings this month", "حجوزات الشهر")}
                  value={number(data.bookings.total)}
                  note={`${count(data.bookings.apartments, "apartment")} · ${count(data.bookings.cars, "car")}`}
                />
                <Kpi
                  icon="building"
                  label={t("Occupancy", "نسبة الإشغال")}
                  value={`${data.occupancy}%`}
                  note={t(
                    "Average of apartments live in the app",
                    "متوسط الشقق الظاهرة في التطبيق",
                  )}
                />
                <Kpi
                  icon="users"
                  label={t("Registered guests", "الضيوف المسجلون")}
                  value={number(data.guests.total)}
                  note={t(
                    `${number(data.guests.newThisMonth)} new this month`,
                    `${number(data.guests.newThisMonth)} جديد هذا الشهر`,
                  )}
                />
              </KpiGrid>
              <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
                {data.monthlyRevenue && (
                  <RevenueChart months={data.monthlyRevenue} />
                )}
                <Card title={t("Needs action", "يحتاج إلى إجراء")}>
                  {tasks.map((task) => (
                    <Link
                      key={task.title}
                      to={task.to}
                      className="flex items-center justify-between gap-3 border-t border-line pt-3 first-of-type:border-t-0 first-of-type:pt-0"
                    >
                      <span>
                        <span className="block font-medium">{task.title}</span>
                        <span className="block text-caption text-muted">
                          {task.note}
                        </span>
                      </span>
                      <Badge tone="warning">{number(task.count)}</Badge>
                    </Link>
                  ))}
                  {!tasks.length && (
                    <p className="text-muted">
                      {t(
                        "Nothing needs your action",
                        "لا يوجد ما يحتاج إلى إجراء",
                      )}
                    </p>
                  )}
                </Card>
              </div>
              {data.arrivingToday && data.departingToday && (
                <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
                  <Day
                    title={t("Arriving today", "الوصول اليوم")}
                    list={data.arrivingToday}
                  />
                  <Day
                    title={t("Departing today", "المغادرة اليوم")}
                    list={data.departingToday}
                    leaving
                  />
                </div>
              )}
              {data.latestBookings && <Latest bookings={data.latestBookings} />}
            </>
          );
        }}
      </Load>
    </Page>
  );
};

export default Overview;
