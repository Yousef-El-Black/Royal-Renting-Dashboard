import { useState } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import { Checkbox, Toggle } from "../../components/fields";
import { ReasonDialog } from "../../components/ReasonDialog";
import {
  Actions,
  Badge,
  Card,
  Divider,
  Empty,
  Load,
  Ltr,
  Notice,
  Pagination,
  Pills,
  Row,
  StatusBadge,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { CHANGE_STATUSES, CHANGE_TYPES } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import type {
  Booking,
  ChangeRequest,
  Page as List,
  Rules,
} from "../../lib/types";
import { PaymentDialog } from "./parts";

const AutoApprove = () => {
  const { t } = useI18n();
  const { can } = useAuth();
  const { data } = useGet<Rules>("/booking-rules");
  const save = useSave(
    (on: boolean) => api.put("/booking-rules", { autoApproveExtensions: on }),
    { done: t("Saved", "تم الحفظ") },
  );
  if (!data) return null;
  const label = t(
    "Auto-approve extensions when the apartment is free",
    "الموافقة التلقائية على التمديد عند توفر الشقة",
  );
  return (
    <div className="flex items-center gap-3">
      <span>{label}</span>
      <Toggle
        label={label}
        checked={data.autoApproveExtensions}
        disabled={!can("settings:manage") || save.isPending}
        onChange={(on) => save.mutate(on)}
      />
    </div>
  );
};

const Side = ({
  title,
  dates,
  nights,
}: {
  title: string;
  dates: string;
  nights: string;
}) => (
  <div className="flex flex-1 flex-col gap-1 rounded-md border border-line p-4">
    <span className="text-caption text-muted">{title}</span>
    <strong className="text-action">{dates}</strong>
    <span className="text-muted">{nights}</span>
  </div>
);

const Request = ({
  request,
  booking,
}: {
  request: ChangeRequest;
  booking: Booking;
}) => {
  const { t, range, count, money, time, day, moment } = useI18n();
  const { can } = useAuth();
  const [dialog, setDialog] = useState<"decline" | "payment" | null>(null);
  const [waive, setWaive] = useState(false);
  const cancelling = request.type === "cancel";
  const pending = request.status === "pending";
  // What the guest was promised when they asked.
  const refund = waive ? booking.total : -request.difference;
  const fee = booking.total + request.difference;
  const path = `/bookings/manage/changes/${request._id}`;
  const approve = useSave(
    () =>
      waive
        ? api.post(`/bookings/manage/${booking._id}/cancel`, {
            fee: 0,
            reason: request.reason || undefined,
          })
        : api.post(`${path}/approve`),
    { done: t("Request approved", "تمت الموافقة على الطلب") },
  );
  const decline = useSave(
    (reason: string) => api.post(`${path}/decline`, { reason }),
    {
      done: t("Request declined", "تم رفض الطلب"),
      onDone: () => setDialog(null),
    },
  );
  const { guestName } = booking;
  const checkOut = request.checkOut ?? booking.checkOut;
  const applied = request.status === "applied";
  return (
    <Card
      title={
        cancelling
          ? t(`Cancel ${guestName}'s booking`, `إلغاء حجز ${guestName}`)
          : request.type === "extend"
            ? t(`Extend ${guestName}'s stay`, `تمديد إقامة ${guestName}`)
            : t(`Change ${guestName}'s dates`, `تغيير تواريخ ${guestName}`)
      }
      note={
        <Link to={`/bookings/${booking._id}`} className="hover:underline">
          <Ltr>{booking.number}</Ltr> · {booking.apartment.title}
        </Link>
      }
      action={<StatusBadge status={CHANGE_STATUSES[request.status]} />}
    >
      {!cancelling && (
        <div className="flex gap-3 max-sm:flex-col">
          {!applied && (
            <Side
              title={t("Current booking", "الحجز الحالي")}
              dates={range(booking.checkIn, booking.checkOut)}
              nights={count(booking.nightCount, "night")}
            />
          )}
          <Side
            title={
              request.type === "extend"
                ? t("After extension", "بعد التمديد")
                : t("After the change", "بعد التغيير")
            }
            dates={range(request.checkIn ?? booking.checkIn, checkOut)}
            nights={count(request.nightCount, "night")}
          />
        </div>
      )}
      {cancelling && request.reason && (
        <Row label={t("Guest's reason", "سبب الضيف")}>{request.reason}</Row>
      )}
      {cancelling && (
        <>
          <Row label={t("Booking total", "إجمالي الحجز")}>
            {money(booking.total)}
          </Row>
          <Row label={t("Charge under the policy", "الخصم وفق السياسة")}>
            {money(waive ? 0 : fee)}
          </Row>
          {pending && fee > 0 && (
            <Checkbox
              checked={waive}
              onChange={setWaive}
              label={t("Don't charge the guest", "إعفاء الضيف من الخصم")}
            />
          )}
          <Divider />
          <Row label={t("Refund amount", "المبلغ المسترد")} strong>
            {money(refund)}
          </Row>
        </>
      )}
      {!cancelling && (
        <>
          <Divider />
          <Row
            strong
            label={
              request.difference < 0
                ? t("Goes back to the guest", "يُرد إلى الضيف")
                : t("Guest pays the difference", "الفرق المطلوب من الضيف")
            }
          >
            {request.difference
              ? money(Math.abs(request.difference))
              : t("No difference", "لا يوجد فرق")}
          </Row>
          <Row label={t("Door code extension", "تمديد صلاحية رمز الباب")}>
            {t(
              `Automatic, until ${day(checkOut)}, ${time(booking.checkOutTime)}`,
              `تلقائيًا حتى ${day(checkOut)}، ${time(booking.checkOutTime)}`,
            )}
          </Row>
        </>
      )}
      {request.declineReason && (
        <Row label={t("Decline reason", "سبب الرفض")}>
          {request.declineReason}
        </Row>
      )}
      {request.status === "awaiting_payment" && (
        <Notice
          tone="warning"
          icon="clock"
          action={
            can("bookings:manage") && (
              <Button small onClick={() => setDialog("payment")}>
                {t("Record payment", "تسجيل الدفع")}
              </Button>
            )
          }
        >
          {request.payUntil &&
            t(
              `The guest can pay until ${moment(request.payUntil)}`,
              `يمكن للضيف الدفع حتى ${moment(request.payUntil)}`,
            )}
        </Notice>
      )}
      {pending && (
        <>
          <Notice
            icon="bell"
            title={t(
              "What does the guest get when you approve?",
              "ما الذي يصل إلى الضيف عند الموافقة؟",
            )}
          >
            {cancelling
              ? t(
                  "A notification that the booking is cancelled, with the refund amount.",
                  "إشعار بإلغاء الحجز وقيمة المبلغ المسترد.",
                )
              : request.difference > 0
                ? t(
                    "A notification to pay the difference. The change applies once it is paid.",
                    "إشعار لدفع الفرق. يُطبّق التعديل بعد إتمام الدفع.",
                  )
                : t(
                    "A notification that the change is done.",
                    "إشعار بأن التعديل تم.",
                  )}
          </Notice>
          {can(cancelling ? "refunds:approve" : "bookings:manage") && (
            <Actions>
              <Button
                variant="primary"
                icon="check"
                busy={approve.isPending}
                onClick={() => approve.mutate()}
              >
                {cancelling
                  ? t("Approve and refund", "الموافقة ورد المبلغ")
                  : t("Approve", "موافقة")}
              </Button>
              <Button variant="danger" onClick={() => setDialog("decline")}>
                {t("Decline", "رفض")}
              </Button>
            </Actions>
          )}
        </>
      )}
      {dialog === "decline" && (
        <ReasonDialog
          title={t("Decline the request", "رفض الطلب")}
          submit={t("Decline", "رفض")}
          busy={decline.isPending}
          onClose={() => setDialog(null)}
          onSubmit={(reason) => decline.mutate(reason)}
        />
      )}
      {dialog === "payment" && (
        <PaymentDialog
          path={`${path}/confirm-payment`}
          amount={request.difference}
          askMethod={false}
          onClose={() => setDialog(null)}
        />
      )}
    </Card>
  );
};

const Changes = () => {
  const { t, number, count, range, money, ago, label } = useI18n();
  const { tab, page, set, setPage } = useListState({ tab: "pending" });
  const [chosen, setChosen] = useState<string | null>(null);
  const query = useGet<List<"requests", ChangeRequest> & { pending: number }>(
    "/bookings/manage/changes",
    { tab, page },
  );
  const pending = query.data?.pending ?? 0;
  return (
    <Page
      title={t("Changes and cancellations", "طلبات التعديل والإلغاء")}
      subtitle={
        query.data &&
        t(
          `${count(pending, "request")} waiting for approval`,
          `${count(pending, "request")} بانتظار الموافقة`,
        )
      }
    >
      <Toolbar>
        <Pills
          value={tab}
          onChange={(next) => {
            setChosen(null);
            set({ tab: next });
          }}
          options={[
            {
              value: "pending",
              label: `${t("Pending", "قيد الانتظار")} (${number(pending)})`,
            },
            { value: "approved", label: t("Approved", "تمت الموافقة") },
            { value: "declined", label: t("Declined", "مرفوضة") },
          ]}
        />
        <AutoApprove />
      </Toolbar>
      <Load query={query}>
        {({ requests, total, pages }) => {
          const list = requests.filter(({ booking }) => booking);
          const open = list.find(({ _id }) => _id === chosen) ?? list[0];
          if (!open?.booking) {
            return (
              <Card>
                <Empty>{t("No requests here", "لا توجد طلبات هنا")}</Empty>
              </Card>
            );
          }
          return (
            <div className="grid items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-5">
              <div className="flex flex-col gap-3">
                {list.map((request) => (
                  <button
                    key={request._id}
                    type="button"
                    aria-pressed={request === open}
                    onClick={() => setChosen(request._id)}
                    className={`flex flex-col gap-1.5 rounded-lg border bg-white p-4 text-start ${
                      request === open
                        ? "border-ink"
                        : "border-line hover:border-line-strong"
                    }`}
                  >
                    <span className="flex w-full items-center justify-between gap-3">
                      <strong className="font-semibold">
                        {request.booking?.guestName}
                      </strong>
                      <Badge tone={CHANGE_TYPES[request.type].tone}>
                        {label(CHANGE_TYPES[request.type])}
                      </Badge>
                    </span>
                    <span>
                      {request.booking?.apartment.title} ·{" "}
                      {request.type === "cancel"
                        ? money(request.booking?.total ?? 0)
                        : range(
                            request.checkIn ?? request.booking!.checkIn,
                            request.checkOut ?? request.booking!.checkOut,
                          )}
                    </span>
                    <span className="flex w-full justify-between text-caption text-muted">
                      <Ltr>{request.booking?.number}</Ltr>
                      <span>{ago(request.createdAt)}</span>
                    </span>
                  </button>
                ))}
                {pages > 1 && (
                  <Pagination
                    {...{ page, pages, total }}
                    shown={requests.length}
                    size={10}
                    onChange={setPage}
                  />
                )}
              </div>
              <Request key={open._id} request={open} booking={open.booking} />
            </div>
          );
        }}
      </Load>
    </Page>
  );
};

export default Changes;
