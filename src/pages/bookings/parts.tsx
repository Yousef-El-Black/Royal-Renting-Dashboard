import { useState } from "react";
import { Link } from "react-router";
import { Button, ButtonLink } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import {
  NumberField,
  SelectField,
  TextAreaField,
} from "../../components/fields";
import {
  Badge,
  Card,
  Divider,
  Ltr,
  Notice,
  Row,
  StatusBadge,
} from "../../components/ui";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { ACTIVITIES, ID_STATUSES, PAYMENT_METHODS } from "../../lib/labels";
import { useOptions, whatsappLink } from "../../lib/options";
import type {
  Activity,
  BookingDetails,
  Cancellation,
  CarBooking,
  GuestProfile,
  PaymentMethod,
  Refund,
} from "../../lib/types";

// What the pages of an apartment's booking and a car's booking share.
type AnyBooking = BookingDetails | CarBooking;

export const GuestCard = ({ booking }: { booking: AnyBooking }) => {
  const { t } = useI18n();
  const { can } = useAuth();
  const canOpen = Boolean(booking.guestId) && can("bookings:manage");
  const { data } = useGet<GuestProfile>(
    `/guests/manage/${booking.guestId}`,
    undefined,
    canOpen,
  );
  return (
    <Card title={t("Guest", "الضيف")}>
      <Row label={t("Name", "الاسم")}>
        {canOpen ? (
          <Link to={`/guests/${booking.guestId}`} className="hover:underline">
            {booking.guestName}
          </Link>
        ) : (
          booking.guestName
        )}
      </Row>
      <Row label={t("Phone", "الهاتف")}>
        {booking.guestPhone ? (
          <a href={`tel:${booking.guestPhone}`} className="hover:underline">
            <Ltr>{booking.guestPhone}</Ltr>
          </a>
        ) : (
          "–"
        )}
      </Row>
      {booking.guestEmail && (
        <Row label={t("Email", "البريد الإلكتروني")}>
          <Ltr>{booking.guestEmail}</Ltr>
        </Row>
      )}
      {data && (
        <>
          <Row label={t("ID document", "إثبات الهوية")}>
            <StatusBadge status={ID_STATUSES[data.id.status]} />
          </Row>
          <Row label={t("Bookings", "الحجوزات")}>{data.stats.bookings}</Row>
        </>
      )}
      {booking.guestPhone && (
        <ButtonLink to={whatsappLink(booking.guestPhone)} icon="whatsapp">
          {t("Message on WhatsApp", "مراسلة عبر واتساب")}
        </ButtonLink>
      )}
    </Card>
  );
};

export const PaymentRows = ({ booking }: { booking: AnyBooking }) => {
  const { t, money, label } = useI18n();
  return (
    <>
      <Divider />
      <Row label={t("Total", "الإجمالي")} strong>
        {money(booking.total)}
      </Row>
      <Row label={t("Paid", "المدفوع")}>{money(booking.amountPaid)}</Row>
      {booking.paymentMethod && (
        <Row label={t("Paid with", "وسيلة الدفع")}>
          {label(PAYMENT_METHODS[booking.paymentMethod])}
        </Row>
      )}
      {booking.cancellationFee ? (
        <Row label={t("Cancellation fee", "رسوم الإلغاء")}>
          {money(booking.cancellationFee)}
        </Row>
      ) : null}
      <Refunds refunds={booking.refunds} />
    </>
  );
};

const Refunds = ({ refunds }: { refunds: Refund[] }) => {
  const { t, money, day } = useI18n();
  const { can } = useAuth();
  return refunds.map((refund) => (
    <div key={refund.number} className="flex flex-col gap-2">
      <Row
        label={t("Refund", "المبلغ المسترد")}
        note={
          <>
            <Ltr>{refund.number}</Ltr> · {day(refund.createdAt)}
          </>
        }
      >
        <span className="flex flex-col items-end gap-1">
          {money(refund.amount)}
          <StatusBadge
            status={
              refund.status === "done"
                ? { en: "Sent", ar: "تم التحويل", tone: "success" }
                : { en: "To send", ar: "بانتظار التحويل", tone: "warning" }
            }
          />
        </span>
      </Row>
      {refund.status === "pending" && can("payments:view") && (
        <ButtonLink small to={`/payments?tab=refunds&q=${refund.number}`}>
          {t("Open in payments", "فتح في المدفوعات")}
        </ButtonLink>
      )}
    </div>
  ));
};

export const ActivityCard = ({ activity }: { activity: Activity[] }) => {
  const { t, moment, label } = useI18n();
  return (
    <Card title={t("Activity", "سجل النشاط")}>
      <ol className="flex flex-col gap-4">
        {activity.map((item, index) => (
          <li key={index} className="flex gap-3">
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-ink" />
            <span>
              <span className="block font-medium">
                {label(ACTIVITIES[item.type]) || item.type}
              </span>
              <span className="block text-caption text-muted">
                {moment(item.at)}
                {item.staffName && ` · ${item.staffName}`}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
};

// Payments made outside the app: cash, a transfer, and so on.
export const PaymentDialog = ({
  path,
  amount,
  askMethod = true,
  onClose,
}: {
  path: string;
  amount: number;
  askMethod?: boolean;
  onClose: () => void;
}) => {
  const { t, money } = useI18n();
  const methods = useOptions<PaymentMethod>(PAYMENT_METHODS);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const save = useSave(() => api.post(path, askMethod ? { method } : {}), {
    done: t("Payment recorded", "تم تسجيل الدفع"),
    onDone: onClose,
  });
  return (
    <Dialog
      title={t("Record payment", "تسجيل الدفع")}
      subtitle={t(
        "For payments received outside the app",
        "للمبالغ التي وصلت من خارج التطبيق",
      )}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Record payment", "تسجيل الدفع")}
      busy={save.isPending}
    >
      <Row label={t("Amount", "المبلغ")} strong>
        {money(amount)}
      </Row>
      {askMethod && (
        <SelectField
          label={t("Paid with", "وسيلة الدفع")}
          value={method}
          onChange={setMethod}
          options={methods}
        />
      )}
      <p className="text-muted">
        {t(
          "The booking is confirmed and the guest is told right away.",
          "يُؤكَّد الحجز ويصل إشعار إلى الضيف فورًا.",
        )}
      </p>
    </Dialog>
  );
};

export const CancelCard = ({
  path,
  cancellation,
  paid,
}: {
  path: string;
  cancellation?: Cancellation | null;
  paid: boolean;
}) => {
  const { t, money, moment } = useI18n();
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  const allowed = can("refunds:approve") || (!paid && can("bookings:manage"));
  if (!cancellation || !allowed) return null;
  return (
    <Card title={t("Cancel booking", "إلغاء الحجز")}>
      <p className="text-muted">
        {!paid
          ? t(
              "Nothing has been paid yet, so there is nothing to refund.",
              "لم يُدفع أي مبلغ بعد، لذلك لا يوجد ما يُسترد.",
            )
          : cancellation.free
            ? t(
                `Cancelling is free until ${moment(cancellation.freeUntil)}. The full amount goes back to the guest.`,
                `الإلغاء مجاني حتى ${moment(cancellation.freeUntil)}، ويُرد المبلغ كاملًا إلى الضيف.`,
              )
            : t(
                `The free cancellation time has passed. The policy keeps ${money(cancellation.cancellationFee)}.`,
                `انتهت مهلة الإلغاء المجاني. تُخصم ${money(cancellation.cancellationFee)} وفق السياسة.`,
              )}
      </p>
      <Button variant="danger" onClick={() => setOpen(true)}>
        {t("Cancel booking", "إلغاء الحجز")}
      </Button>
      {open && (
        <CancelDialog
          {...{ path, cancellation, paid }}
          onClose={() => setOpen(false)}
        />
      )}
    </Card>
  );
};

const CancelDialog = ({
  path,
  cancellation,
  paid,
  onClose,
}: {
  path: string;
  cancellation: Cancellation;
  paid: boolean;
  onClose: () => void;
}) => {
  const { t, money } = useI18n();
  const [fee, setFee] = useState<number | null>(cancellation.cancellationFee);
  const [reason, setReason] = useState("");
  const save = useSave(
    () =>
      api.post(path, {
        reason: reason || undefined,
        fee: paid ? (fee ?? 0) : undefined,
      }),
    { done: t("Booking cancelled", "تم إلغاء الحجز"), onDone: onClose },
  );
  return (
    <Dialog
      title={
        paid
          ? t("Cancel and refund", "إلغاء ورد المبلغ")
          : t("Cancel booking", "إلغاء الحجز")
      }
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Cancel booking", "إلغاء الحجز")}
      danger
      busy={save.isPending}
    >
      {paid && (
        <>
          <Row label={t("Amount paid", "المبلغ المدفوع")}>
            {money(cancellation.amountPaid)}
          </Row>
          <NumberField
            label={t("Cancellation fee, EGP", "رسوم الإلغاء بالجنيه")}
            min={0}
            max={cancellation.amountPaid}
            value={fee}
            onChange={setFee}
            hint={t(
              `The policy says ${money(cancellation.cancellationFee)}`,
              `حسب السياسة: ${money(cancellation.cancellationFee)}`,
            )}
          />
          <Row label={t("Refund to the guest", "المسترد للضيف")} strong>
            {money(Math.max(0, cancellation.amountPaid - (fee ?? 0)))}
          </Row>
        </>
      )}
      <TextAreaField
        label={t("Reason (optional)", "السبب (اختياري)")}
        rows={2}
        value={reason}
        onChange={setReason}
      />
      <Notice tone="warning">
        {t(
          "This can't be undone. The guest is told right away.",
          "لا يمكن التراجع عن الإلغاء، ويصل إشعار إلى الضيف فورًا.",
        )}
      </Notice>
    </Dialog>
  );
};

export const SourceBadge = ({ source }: { source: AnyBooking["source"] }) => {
  const { t } = useI18n();
  return (
    <Badge>
      {source === "app"
        ? t("Booked in the app", "من التطبيق")
        : t("Added by the team", "أضافه الفريق")}
    </Badge>
  );
};
