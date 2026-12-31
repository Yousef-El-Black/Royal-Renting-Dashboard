import { ExportButton } from "../../components/ExportButton";
import {
  isReady,
  PERIOD,
  periodParams,
  PeriodPicker,
} from "../../components/PeriodPicker";
import {
  Bar,
  Card,
  Kpi,
  KpiGrid,
  Load,
  Row,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { useAuth } from "../../lib/auth";
import { useGet } from "../../lib/data";
import { addDays } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { PAYMENT_METHODS } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import type { Report } from "../../lib/types";

const Funnel = ({ report }: { report: Report }) => {
  const { t, number } = useI18n();
  const names = {
    opened: t("Opened the app", "فتح التطبيق"),
    viewed: t("Viewed an apartment or car", "شاهد شقة أو سيارة"),
    started: t("Started booking", "بدأ الحجز"),
    paid: t("Paid", "أتم الدفع"),
  };
  const most = Math.max(1, ...report.funnel.map(({ count }) => count));
  return (
    <Card
      title={t(
        "From opening the app to paying",
        "رحلة الضيف من فتح التطبيق إلى الدفع",
      )}
      action={
        <span className="text-caption text-muted">
          {t("Share of the previous step", "النسبة من الخطوة السابقة")}
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {report.funnel.map((item) => (
          <div key={item.step} className="flex flex-col gap-2">
            <strong className="text-heading font-semibold">
              {number(item.count)}
            </strong>
            <span>{names[item.step]}</span>
            <Bar
              percent={(item.count / most) * 100}
              tone={item.step === "paid" ? "gold" : "ink"}
            />
            <span className="text-caption text-muted">
              {item.percent === null
                ? t("Starting point", "نقطة البداية")
                : `${number(item.percent)}%`}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
};

const Sources = ({ report }: { report: Report }) => {
  const { t, money } = useI18n();
  const most = Math.max(
    1,
    ...report.revenueBySource.map(({ amount }) => amount),
  );
  return (
    <Card title={t("Revenue by source", "الإيراد حسب المصدر")}>
      {report.revenueBySource.map((source) => (
        <div key={source.type + source.areaId} className="flex flex-col gap-2">
          <Row
            label={
              source.type === "cars"
                ? t("Cars", "السيارات")
                : source.type === "area"
                  ? t(`${source.name} apartments`, `شقق ${source.name}`)
                  : t("Other apartments", "شقق أخرى")
            }
          >
            {money(source.amount)}
          </Row>
          <Bar percent={(source.amount / most) * 100} />
        </div>
      ))}
      {!report.revenueBySource.length && (
        <p className="text-muted">
          {t("No revenue in this period", "لا يوجد إيراد في هذه الفترة")}
        </p>
      )}
    </Card>
  );
};

const Methods = ({ report }: { report: Report }) => {
  const { t, money, label } = useI18n();
  const { ios, android } = report.devices;
  const devices = ios + android;
  const share = (value: number) =>
    devices ? `${Math.round((value / devices) * 100)}%` : "–";
  return (
    <Card title={t("Payment methods and devices", "وسائل الدفع والأجهزة")}>
      {report.paymentMethods.map((item) => (
        <div key={item.method} className="flex flex-col gap-2">
          <Row
            label={
              item.method
                ? label(PAYMENT_METHODS[item.method])
                : t("Other", "أخرى")
            }
          >
            {money(item.amount)} · {item.percent}%
          </Row>
          <Bar percent={item.percent} />
        </div>
      ))}
      <Row label={t("iPhone users", "مستخدمو iPhone")}>{share(ios)}</Row>
      <Row label={t("Android users", "مستخدمو Android")}>{share(android)}</Row>
    </Card>
  );
};

const Reports = () => {
  const { t, money, number, count, range } = useI18n();
  const { can } = useAuth();
  const {
    set,
    page: _page,
    setPage: _setPage,
    ...period
  } = useListState(PERIOD);
  const ready = isReady(period);
  const params = periodParams(period);
  const query = useGet<Report>("/reports", params, ready);
  const files = [
    {
      path: "/reports/bookings.xlsx",
      title: t("Bookings list", "كشف الحجوزات"),
      note: t("Apartments and cars", "الشقق والسيارات"),
      type: "Excel",
    },
    {
      path: "/reports/payments.xlsx",
      title: t("Payments statement", "كشف المدفوعات"),
      note: t("Transactions and refunds", "العمليات والاسترداد"),
      type: "Excel",
    },
    ...(can("bookings:manage")
      ? [
          {
            path: "/reports/guests.xlsx",
            title: t("Guest data", "بيانات الضيوف"),
            note: t("Accounts and bookings", "الحسابات والحجوزات"),
            type: "Excel",
          },
        ]
      : []),
    {
      path: "/reports/occupancy.pdf",
      title: t("Occupancy report", "تقرير الإشغال"),
      note: t("For each apartment", "لكل شقة على حدة"),
      type: "PDF",
    },
  ];
  return (
    <Page
      title={t("Reports", "التقارير")}
      subtitle={
        query.data &&
        range(query.data.period.from, addDays(query.data.period.to, -1))
      }
    >
      <Toolbar>
        <PeriodPicker value={period} onChange={set} />
        {ready && (
          <ExportButton path="/reports/report.pdf" params={params}>
            {t("Export full PDF report", "تصدير التقرير كاملًا PDF")}
          </ExportButton>
        )}
      </Toolbar>
      <Load query={query}>
        {(report) => {
          const change = report.previousNetRevenue
            ? Math.round(
                ((report.netRevenue - report.previousNetRevenue) /
                  report.previousNetRevenue) *
                  100,
              )
            : null;
          return (
            <>
              <KpiGrid>
                <Kpi
                  icon="wallet"
                  label={t("Net revenue", "صافي الإيراد")}
                  value={money(report.netRevenue)}
                  note={
                    change === null
                      ? undefined
                      : t(
                          `${change >= 0 ? "Up" : "Down"} ${Math.abs(change)}% on the period before`,
                          `${change >= 0 ? "أعلى" : "أقل"} بنسبة ${Math.abs(change)}% من الفترة السابقة`,
                        )
                  }
                />
                <Kpi
                  icon="calendar"
                  label={t("Nights booked", "الليالي المحجوزة")}
                  value={number(report.nightsBooked)}
                  note={`${count(report.apartmentBookings, "booking")} · ${count(report.carBookings, "car")}`}
                />
                <Kpi
                  icon="receipt"
                  label={t("Average nightly rate", "متوسط سعر الليلة")}
                  value={money(report.averageNightlyRate)}
                />
                <Kpi
                  icon="clock"
                  label={t("Average stay", "متوسط مدة الإقامة")}
                  value={count(report.averageStay, "night")}
                />
              </KpiGrid>
              <Funnel report={report} />
              <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
                <Sources report={report} />
                <Methods report={report} />
              </div>
            </>
          );
        }}
      </Load>
      {ready && (
        <Card title={t("Ready to export", "ملفات جاهزة للتصدير")}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {files.map((file) => (
              <div
                key={file.path}
                className="flex flex-col gap-3 rounded-md border border-line p-4"
              >
                <div>
                  <div className="font-semibold">{file.title}</div>
                  <div className="text-caption text-muted">{file.note}</div>
                </div>
                <ExportButton small path={file.path} params={params}>
                  {file.type}
                </ExportButton>
              </div>
            ))}
          </div>
        </Card>
      )}
    </Page>
  );
};

export default Reports;
