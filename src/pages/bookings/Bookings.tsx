import { useState } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import { ExportButton } from "../../components/ExportButton";
import { SelectField, TextField } from "../../components/fields";
import { CardLines, Table } from "../../components/Table";
import {
  Actions,
  Empty,
  Load,
  Ltr,
  Pagination,
  Pills,
  StatusBadge,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { useAuth } from "../../lib/auth";
import { useGet } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import {
  BOOKING_STAGES,
  ID_STATUSES,
  OPEN_CHANGES,
  PAYMENT_METHODS,
} from "../../lib/labels";
import { useListState } from "../../lib/listState";
import { useApartmentOptions, useOptions } from "../../lib/options";
import type { Booking, Page as List, PaymentMethod } from "../../lib/types";
import { NewBooking } from "./NewBooking";

export const bookingStatus = (booking: Booking) =>
  booking.openChange && booking.status === "confirmed"
    ? OPEN_CHANGES[booking.openChange.type]
    : BOOKING_STAGES[booking.stage];

const Bookings = () => {
  const { t, number, money, range, label } = useI18n();
  const { can } = useAuth();
  const [adding, setAdding] = useState(false);
  const { page, set, setPage, ...filters } = useListState({
    tab: "all",
    apartmentId: "",
    from: "",
    to: "",
    paymentMethod: "",
    q: "",
  });
  const query = useGet<List<"bookings", Booking>>("/bookings/manage", {
    ...filters,
    page,
  });
  const apartments = useApartmentOptions();
  const methods = useOptions<PaymentMethod>(PAYMENT_METHODS);
  return (
    <Page
      title={t("Apartment bookings", "حجوزات الشقق")}
      subtitle={
        query.data &&
        t(
          `${number(query.data.total)} in this list`,
          `${number(query.data.total)} في هذه القائمة`,
        )
      }
    >
      <Toolbar>
        <Pills
          value={filters.tab}
          onChange={(tab) => set({ tab })}
          options={[
            { value: "all", label: t("All", "الكل") },
            {
              value: "awaiting_payment",
              label: t("Awaiting payment", "بانتظار الدفع"),
            },
            { value: "confirmed", label: t("Confirmed", "مؤكد") },
            { value: "staying", label: t("Staying now", "مقيم حاليًا") },
            { value: "completed", label: t("Completed", "مكتمل") },
            { value: "cancelled", label: t("Cancelled", "ملغي") },
          ]}
        />
        <Actions>
          {can("bookings:manage", "payments:view") && (
            <ExportButton
              path="/reports/bookings.xlsx"
              params={
                filters.from && filters.to
                  ? { period: "custom", from: filters.from, to: filters.to }
                  : { period: "month" }
              }
            >
              {t("Export Excel", "تصدير Excel")}
            </ExportButton>
          )}
          {can("bookings:manage") && (
            <Button
              variant="primary"
              icon="plus"
              onClick={() => setAdding(true)}
            >
              {t("New booking", "حجز جديد")}
            </Button>
          )}
        </Actions>
      </Toolbar>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-4">
        <TextField
          label={t("Search", "بحث")}
          type="search"
          value={filters.q}
          onChange={(q) => set({ q })}
          placeholder={t(
            "Booking no., guest or phone",
            "رقم الحجز أو الضيف أو الهاتف",
          )}
          className="max-lg:col-span-2"
        />
        {apartments.length > 0 && (
          <SelectField
            label={t("Apartment", "الشقة")}
            value={filters.apartmentId}
            onChange={(apartmentId) => set({ apartmentId })}
            placeholder={t("All apartments", "كل الشقق")}
            options={apartments}
          />
        )}
        <SelectField
          label={t("Payment method", "طريقة الدفع")}
          value={filters.paymentMethod}
          onChange={(paymentMethod) => set({ paymentMethod })}
          placeholder={t("All methods", "كل الطرق")}
          options={methods}
        />
        <TextField
          label={t("From", "من")}
          type="date"
          value={filters.from}
          onChange={(from) => set({ from })}
        />
        <TextField
          label={t("To", "إلى")}
          type="date"
          value={filters.to}
          min={filters.from}
          onChange={(to) => set({ to })}
        />
      </div>
      <Load query={query}>
        {({ bookings, total, pages }) => (
          <div className="flex flex-col gap-4">
            <Table
              rows={bookings}
              id={(row) => row._id}
              href={(row) => `/bookings/${row._id}`}
              minWidth={1040}
              columns={[
                {
                  title: t("Booking no.", "رقم الحجز"),
                  width: "100px",
                  cell: (row) => (
                    <Link to={`/bookings/${row._id}`} className="font-medium">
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
                  title: t("Apartment", "الشقة"),
                  width: "1fr",
                  cell: (row) => row.apartment.title,
                },
                {
                  title: t("Dates", "المواعيد"),
                  width: "150px",
                  cell: (row) => range(row.checkIn, row.checkOut),
                },
                {
                  title: t("Total", "الإجمالي"),
                  width: "110px",
                  cell: (row) => (
                    <span className="font-medium">{money(row.total)}</span>
                  ),
                },
                {
                  title: t("Payment", "الدفع"),
                  width: "120px",
                  cell: (row) =>
                    row.paymentMethod
                      ? label(PAYMENT_METHODS[row.paymentMethod])
                      : "–",
                },
                {
                  title: t("ID", "الهوية"),
                  width: "110px",
                  cell: (row) =>
                    row.idStatus ? (
                      <StatusBadge status={ID_STATUSES[row.idStatus]} />
                    ) : (
                      "–"
                    ),
                },
                {
                  title: t("Status", "الحالة"),
                  width: "150px",
                  cell: (row) => <StatusBadge status={bookingStatus(row)} />,
                },
              ]}
              card={(row) => (
                <CardLines
                  title={
                    <Link to={`/bookings/${row._id}`}>{row.guestName}</Link>
                  }
                  badge={<StatusBadge status={bookingStatus(row)} />}
                  line={row.apartment.title}
                  start={range(row.checkIn, row.checkOut)}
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
      {adding && <NewBooking onClose={() => setAdding(false)} />}
    </Page>
  );
};

export default Bookings;
