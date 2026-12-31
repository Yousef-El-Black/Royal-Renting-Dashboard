import { useState } from "react";
import { Link, useParams } from "react-router";
import { Button } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { TextField } from "../../components/fields";
import {
  Actions,
  Card,
  Load,
  Ltr,
  Notice,
  Pills,
  Row,
  StatusBadge,
  Thumb,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { addDays, cairoDay, today } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import type { BookingDetails as Booking } from "../../lib/types";
import { bookingStatus } from "./Bookings";
import {
  ActivityCard,
  CancelCard,
  GuestCard,
  PaymentDialog,
  PaymentRows,
  SourceBadge,
} from "./parts";

const ChangeDialog = ({
  booking,
  onClose,
}: {
  booking: Booking;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [type, setType] = useState<"extend" | "dates">("extend");
  const [checkIn, setCheckIn] = useState(booking.checkIn);
  const [checkOut, setCheckOut] = useState(addDays(booking.checkOut, 1));
  const save = useSave(
    () =>
      api.post(`/bookings/manage/${booking._id}/changes`, {
        type,
        checkOut,
        ...(type === "dates" && { checkIn }),
      }),
    { done: t("Dates saved", "تم حفظ التواريخ"), onDone: onClose },
  );
  return (
    <Dialog
      title={t("Change dates", "تعديل التواريخ")}
      subtitle={t(
        "The server checks that the apartment is free and works out the difference.",
        "يتحقق النظام من توفر الشقة ويحسب فرق السعر.",
      )}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save dates", "حفظ التواريخ")}
      busy={save.isPending}
    >
      <Pills
        value={type}
        onChange={(next) => {
          setType(next);
          setCheckIn(booking.checkIn);
          setCheckOut(addDays(booking.checkOut, next === "extend" ? 1 : 0));
        }}
        options={[
          { value: "extend", label: t("Extend the stay", "تمديد الإقامة") },
          { value: "dates", label: t("Other dates", "تواريخ أخرى") },
        ]}
      />
      {type === "dates" && (
        <TextField
          label={t("Check-in", "الوصول")}
          type="date"
          min={today()}
          value={checkIn}
          onChange={setCheckIn}
          required
        />
      )}
      <TextField
        label={t("Check-out", "المغادرة")}
        type="date"
        min={addDays(
          type === "extend" ? booking.checkOut : checkIn || today(),
          1,
        )}
        value={checkOut}
        onChange={setCheckOut}
        required
      />
    </Dialog>
  );
};

const DoorCodeDialog = ({
  booking,
  onClose,
}: {
  booking: Booking;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const save = useSave(
    () =>
      api.put(`/bookings/manage/${booking._id}/door-code`, {
        code: code || undefined,
      }),
    {
      done: t("New door code saved", "تم حفظ رمز الباب الجديد"),
      onDone: onClose,
    },
  );
  return (
    <Dialog
      title={t("New door code", "رمز باب جديد")}
      subtitle={t(
        "The old code stops working. Set the same code on the door's lock.",
        "يتوقف الرمز القديم. اضبط الرمز نفسه على قفل الباب.",
      )}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save code", "حفظ الرمز")}
      busy={save.isPending}
    >
      <TextField
        label={t("Code", "الرمز")}
        dir="ltr"
        inputMode="numeric"
        pattern="\d{4,8}"
        value={code}
        onChange={(value) => setCode(value.replace(/\D/g, "").slice(0, 8))}
        hint={t(
          "4 to 8 digits. Leave it empty to get a random one.",
          "من 4 إلى 8 أرقام. اتركه فارغًا لإنشاء رمز عشوائي.",
        )}
      />
    </Dialog>
  );
};

const GuideCard = ({ booking }: { booking: Booking }) => {
  const { t, moment } = useI18n();
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  const send = useSave(
    () => api.post(`/bookings/manage/${booking._id}/send-guide`),
    { done: t("Guide sent to the guest", "تم إرسال الدليل إلى الضيف") },
  );
  const { doorCode } = booking;
  return (
    <Card
      title={t("Door code and check-in guide", "رمز الباب ودليل الوصول")}
      note={t("The code changes with every guest", "يتغير الرمز مع كل ضيف")}
    >
      {doorCode ? (
        <>
          <div
            dir="ltr"
            className="flex gap-2 rtl:justify-end"
            aria-label={doorCode.code}
          >
            {[...doorCode.code].map((digit, index) => (
              <span
                key={index}
                className="flex h-14 w-12 items-center justify-center rounded-md border border-line-strong text-price font-semibold"
              >
                {digit}
              </span>
            ))}
          </div>
          <Row label={t("Code valid", "صلاحية الرمز")}>
            {t(
              `${moment(doorCode.validFrom)} to ${moment(doorCode.validUntil)}`,
              `من ${moment(doorCode.validFrom)} حتى ${moment(doorCode.validUntil)}`,
            )}
          </Row>
        </>
      ) : (
        <p className="text-muted">{t("No code yet.", "لا يوجد رمز بعد.")}</p>
      )}
      {booking.wifiName && (
        <Row label={t("Wi-Fi network", "شبكة الواي فاي")}>
          <Ltr>{booking.wifiName}</Ltr>
        </Row>
      )}
      <Row label={t("Shown in the app from", "يظهر في التطبيق من")}>
        {moment(booking.guideAvailableAt)}
      </Row>
      <Row label={t("Last opened in the app", "آخر فتح للدليل من التطبيق")}>
        {booking.guideOpenedAt
          ? moment(booking.guideOpenedAt)
          : t("Not opened yet", "لم يُفتح بعد")}
      </Row>
      <Actions>
        {can("doorCodes:create") && (
          <Button icon="key" onClick={() => setOpen(true)}>
            {t("New door code", "رمز باب جديد")}
          </Button>
        )}
        {can("bookings:manage") && (
          <Button
            icon="mail"
            busy={send.isPending}
            onClick={() => send.mutate()}
          >
            {t("Send the guide now", "إرسال الدليل الآن")}
          </Button>
        )}
      </Actions>
      {open && (
        <DoorCodeDialog booking={booking} onClose={() => setOpen(false)} />
      )}
    </Card>
  );
};

const Nights = ({ booking }: { booking: Booking }) => {
  const { t, money, count } = useI18n();
  // Nights at the same price are one line: "EGP 3,900 × 3 nights".
  const groups = new Map<number, number>();
  booking.nights.forEach(({ price }) =>
    groups.set(price, (groups.get(price) ?? 0) + 1),
  );
  return (
    <>
      {[...groups].map(([price, nights]) => (
        <Row key={price} label={`${money(price)} × ${count(nights, "night")}`}>
          {money(price * nights)}
        </Row>
      ))}
      <Row label={t("Service fee", "رسوم الخدمة")}>
        {booking.serviceFee ? money(booking.serviceFee) : t("Free", "مجانًا")}
      </Row>
    </>
  );
};

const Details = ({ booking }: { booking: Booking }) => {
  const { t, longDay, time, count, moment } = useI18n();
  const { can } = useAuth();
  const [dialog, setDialog] = useState<"payment" | "dates" | null>(null);
  const awaiting = booking.stage === "awaiting_payment";
  const current =
    booking.status === "confirmed" && booking.checkOut >= cairoDay(new Date());
  return (
    <>
      {booking.openChange && (
        <Notice
          tone="warning"
          icon="refresh"
          title={t("The guest has an open request", "لدى الضيف طلب مفتوح")}
          action={
            <Link
              to={`/changes?tab=${booking.openChange.status === "pending" ? "pending" : "approved"}`}
              className="font-semibold underline"
            >
              {t("Review the request", "مراجعة الطلب")}
            </Link>
          }
        />
      )}
      {awaiting && booking.payUntil && (
        <Notice
          tone="warning"
          icon="clock"
          title={t("Awaiting payment", "بانتظار الدفع")}
          action={
            can("bookings:manage") && (
              <Button small onClick={() => setDialog("payment")}>
                {t("Record payment", "تسجيل الدفع")}
              </Button>
            )
          }
        >
          {t(
            `The dates are held until ${moment(booking.payUntil)}`,
            `التواريخ محجوزة حتى ${moment(booking.payUntil)}`,
          )}
        </Notice>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-5">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <Card
            title={t("Stay", "الإقامة")}
            action={
              <span className="flex flex-wrap gap-2">
                <StatusBadge status={bookingStatus(booking)} />
                <SourceBadge source={booking.source} />
              </span>
            }
          >
            <div className="flex gap-4 max-sm:flex-col">
              <Thumb
                src={booking.apartment.cover}
                className="h-40 w-full sm:h-36 sm:w-52"
              />
              <div className="flex flex-col gap-2">
                <strong className="text-action">
                  {booking.apartment.title}
                </strong>
                <span>
                  {t("Check-in", "الوصول")}: {longDay(booking.checkIn)}
                  {t(", ", "، ")}
                  {time(booking.checkInTime)}
                </span>
                <span>
                  {t("Check-out", "المغادرة")}: {longDay(booking.checkOut)}
                  {t(", ", "، ")}
                  {time(booking.checkOutTime)}
                </span>
                <span className="text-muted">
                  {count(booking.nightCount, "night")} ·{" "}
                  {count(booking.adults + booking.children, "guest")}
                </span>
              </div>
            </div>
            {current && can("bookings:manage") && !booking.openChange && (
              <Actions>
                <Button icon="calendar" onClick={() => setDialog("dates")}>
                  {t("Change dates", "تعديل التواريخ")}
                </Button>
              </Actions>
            )}
          </Card>
          {current && <GuideCard booking={booking} />}
          <ActivityCard activity={booking.activity} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <GuestCard booking={booking} />
          <Card title={t("Payment", "الدفع")}>
            <Nights booking={booking} />
            <PaymentRows booking={booking} />
            {booking.cancelReason && (
              <Row label={t("Cancellation reason", "سبب الإلغاء")}>
                {booking.cancelReason}
              </Row>
            )}
          </Card>
          <CancelCard
            path={`/bookings/manage/${booking._id}/cancel`}
            cancellation={booking.cancellation}
            paid={booking.amountPaid > 0}
          />
        </div>
      </div>
      {dialog === "payment" && (
        <PaymentDialog
          path={`/bookings/manage/${booking._id}/confirm-payment`}
          amount={booking.total}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "dates" && (
        <ChangeDialog booking={booking} onClose={() => setDialog(null)} />
      )}
    </>
  );
};

const BookingDetails = () => {
  const { t, moment } = useI18n();
  const { id } = useParams();
  const query = useGet<Booking>(`/bookings/manage/${id}`);
  return (
    <Page
      title={
        query.data
          ? t(`Booking ${query.data.number}`, `حجز \u200e${query.data.number}`)
          : t("Booking", "حجز")
      }
      subtitle={
        query.data &&
        t(
          `Booked ${moment(query.data.createdAt)}`,
          `تم الحجز ${moment(query.data.createdAt)}`,
        )
      }
      back="/bookings"
    >
      <Load query={query}>{(booking) => <Details booking={booking} />}</Load>
    </Page>
  );
};

export default BookingDetails;
