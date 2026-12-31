import { useState } from "react";
import { Link, useParams } from "react-router";
import { Button } from "../../components/Button";
import { ReasonDialog } from "../../components/ReasonDialog";
import {
  Actions,
  Avatar,
  Card,
  Load,
  Ltr,
  Notice,
  Row,
  StatusBadge,
  Thumb,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import type { CarBooking, Rules } from "../../lib/types";
import {
  ActivityCard,
  CancelCard,
  GuestCard,
  PaymentDialog,
  PaymentRows,
  SourceBadge,
} from "../bookings/parts";
import { carStatus } from "./CarBookings";
import { DriverDialog } from "./DriverDialog";

const DriverCard = ({ booking }: { booking: CarBooking }) => {
  const { t, moment, count } = useI18n();
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  const { data: rules } = useGet<Rules>("/booking-rules");
  const send = useSave(
    () => api.post(`/car-bookings/manage/${booking._id}/send-driver`),
    { done: t("Details sent to the guest", "تم إرسال البيانات إلى الضيف") },
  );
  const active =
    booking.status === "confirmed" &&
    booking.stage !== "completed" &&
    can("bookings:manage");
  return (
    <Card
      title={t("Driver", "السائق")}
      note={
        booking.detailsSentAt
          ? t(
              `Details sent ${moment(booking.detailsSentAt)}`,
              `أُرسلت البيانات ${moment(booking.detailsSentAt)}`,
            )
          : rules &&
            booking.sendDetailsAutomatically &&
            t(
              `The guest sees the details ${count(rules.driverDetailsHours, "hour")} before pickup`,
              `تظهر بياناته للضيف قبل الاستلام بـ ${count(rules.driverDetailsHours, "hour")}`,
            )
      }
    >
      {booking.driver ? (
        <div className="flex items-center gap-3">
          <Avatar name={booking.driver.name} />
          <span>
            <span className="block font-medium">{booking.driver.name}</span>
            <span className="block text-caption text-muted">
              <Ltr>{booking.driver.phone}</Ltr>
              {booking.plate &&
                ` · ${t("Plate", "لوحة السيارة:")} ${booking.plate}`}
            </span>
          </span>
        </div>
      ) : (
        <p className="text-muted">
          {t("No driver assigned yet.", "لم يُعيَّن سائق بعد.")}
        </p>
      )}
      {active && (
        <Actions>
          <Button
            variant={booking.driver ? "secondary" : "primary"}
            icon="car"
            onClick={() => setOpen(true)}
          >
            {booking.driver
              ? t("Change driver", "تغيير السائق")
              : t("Assign driver", "تعيين سائق")}
          </Button>
          {booking.driver && !booking.detailsSentAt && (
            <Button
              icon="bell"
              busy={send.isPending}
              onClick={() => send.mutate()}
            >
              {t("Send details now", "إرسال البيانات الآن")}
            </Button>
          )}
        </Actions>
      )}
      {open && (
        <DriverDialog booking={booking} onClose={() => setOpen(false)} />
      )}
    </Card>
  );
};

const CancelRequest = ({ booking }: { booking: CarBooking }) => {
  const { t, money, moment } = useI18n();
  const { can } = useAuth();
  const [declining, setDeclining] = useState(false);
  const path = `/car-bookings/manage/${booking._id}`;
  const approve = useSave(() => api.post(`${path}/cancel`, {}), {
    done: t("Booking cancelled", "تم إلغاء الحجز"),
  });
  const decline = useSave(
    (reason: string) => api.post(`${path}/decline-cancellation`, { reason }),
    {
      done: t("Request declined", "تم رفض الطلب"),
      onDone: () => setDeclining(false),
    },
  );
  const request = booking.cancelRequest;
  if (request?.status !== "pending" || booking.status !== "confirmed") {
    return null;
  }
  return (
    <Card
      title={t("The guest asked to cancel", "طلب الضيف إلغاء الحجز")}
      note={moment(request.requestedAt)}
      className="border-warning!"
    >
      {request.reason && (
        <Row label={t("Guest's reason", "سبب الضيف")}>{request.reason}</Row>
      )}
      <Row label={t("Charge under the policy", "الخصم وفق السياسة")}>
        {money(request.cancellationFee)}
      </Row>
      <Row label={t("Refund amount", "المبلغ المسترد")} strong>
        {money(booking.amountPaid - request.cancellationFee)}
      </Row>
      {can("refunds:approve") && (
        <Actions>
          <Button
            variant="primary"
            icon="check"
            busy={approve.isPending}
            onClick={() => approve.mutate()}
          >
            {t("Approve and refund", "الموافقة ورد المبلغ")}
          </Button>
          <Button variant="danger" onClick={() => setDeclining(true)}>
            {t("Decline", "رفض")}
          </Button>
        </Actions>
      )}
      {declining && (
        <ReasonDialog
          title={t("Decline the request", "رفض الطلب")}
          submit={t("Decline", "رفض")}
          busy={decline.isPending}
          onClose={() => setDeclining(false)}
          onSubmit={(reason) => decline.mutate(reason)}
        />
      )}
    </Card>
  );
};

const Details = ({ booking }: { booking: CarBooking }) => {
  const { t, moment, count, money } = useI18n();
  const { can } = useAuth();
  const [paying, setPaying] = useState(false);
  const path = `/car-bookings/manage/${booking._id}`;
  const withDriver = booking.service === "with_driver";
  return (
    <>
      {booking.stage === "awaiting_payment" && booking.payUntil && (
        <Notice
          tone="warning"
          icon="clock"
          title={t("Awaiting payment", "بانتظار الدفع")}
          action={
            can("bookings:manage") && (
              <Button small onClick={() => setPaying(true)}>
                {t("Record payment", "تسجيل الدفع")}
              </Button>
            )
          }
        >
          {t(
            `The car is held until ${moment(booking.payUntil)}`,
            `السيارة محجوزة حتى ${moment(booking.payUntil)}`,
          )}
        </Notice>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-5">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <CancelRequest booking={booking} />
          <Card
            title={t("Car", "السيارة")}
            action={
              <span className="flex flex-wrap gap-2">
                <StatusBadge status={carStatus(booking)} />
                <SourceBadge source={booking.source} />
              </span>
            }
          >
            <div className="flex gap-4 max-sm:flex-col">
              <Thumb
                src={booking.car.cover}
                className="h-40 w-full sm:h-32 sm:w-52"
              />
              <div className="flex flex-col gap-2">
                <strong className="text-action">{booking.car.name}</strong>
                <span>
                  {withDriver
                    ? t("With driver", "مع سائق")
                    : t("Self-drive", "بدون سائق")}{" "}
                  · {count(booking.days, "day")}
                </span>
                {booking.car.seats && (
                  <span className="text-muted">
                    {count(booking.car.seats, "seat")}
                  </span>
                )}
              </div>
            </div>
          </Card>
          <Card title={t("Route and times", "المسار والمواعيد")}>
            <Row label={t("Pickup", "الاستلام")}>
              {moment(booking.pickUpAt)}
            </Row>
            <Row label={t("From", "من")}>{booking.from.text}</Row>
            <Row label={t("Drop-off", "التسليم")}>
              {moment(booking.dropOffAt)}
            </Row>
            <Row label={t("To", "إلى")}>{booking.to.text}</Row>
            {booking.apartmentBooking && (
              <Row label={t("Apartment booking", "حجز الشقة")}>
                <Link
                  to={`/bookings/${booking.apartmentBooking._id}`}
                  className="underline"
                >
                  <Ltr>
                    {booking.apartmentBooking.number ??
                      t("Open booking", "فتح الحجز")}
                  </Ltr>
                </Link>
              </Row>
            )}
          </Card>
          {withDriver && <DriverCard booking={booking} />}
          <ActivityCard activity={booking.activity} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <GuestCard booking={booking} />
          <Card title={t("Payment", "الدفع")}>
            <Row
              label={`${money(booking.dayPrice)} × ${count(booking.days, "day")}`}
            >
              {money(booking.dayPrice * booking.days)}
            </Row>
            {booking.airportFee > 0 && (
              <Row label={t("Airport delivery fee", "رسوم التوصيل للمطار")}>
                {money(booking.airportFee)}
              </Row>
            )}
            <PaymentRows booking={booking} />
            {booking.cancelReason && (
              <Row label={t("Cancellation reason", "سبب الإلغاء")}>
                {booking.cancelReason}
              </Row>
            )}
          </Card>
          {booking.cancelRequest?.status !== "pending" && (
            <CancelCard
              path={`${path}/cancel`}
              cancellation={booking.cancellation}
              paid={booking.amountPaid > 0}
            />
          )}
        </div>
      </div>
      {paying && (
        <PaymentDialog
          path={`${path}/confirm-payment`}
          amount={booking.total}
          onClose={() => setPaying(false)}
        />
      )}
    </>
  );
};

const CarBookingDetails = () => {
  const { t, moment } = useI18n();
  const { id } = useParams();
  const query = useGet<CarBooking>(`/car-bookings/manage/${id}`);
  return (
    <Page
      title={
        query.data
          ? t(
              `Car booking ${query.data.number}`,
              `حجز سيارة \u200e${query.data.number}`,
            )
          : t("Car booking", "حجز سيارة")
      }
      subtitle={
        query.data &&
        t(
          `Booked ${moment(query.data.createdAt)}`,
          `تم الحجز ${moment(query.data.createdAt)}`,
        )
      }
      back="/car-bookings"
    >
      <Load query={query}>{(booking) => <Details booking={booking} />}</Load>
    </Page>
  );
};

export default CarBookingDetails;
