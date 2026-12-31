import { useState } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { ExportButton } from "../../components/ExportButton";
import { TextField } from "../../components/fields";
import {
  isReady,
  PERIOD,
  periodParams,
  PeriodPicker,
} from "../../components/PeriodPicker";
import { CardLines, Table } from "../../components/Table";
import {
  Actions,
  Empty,
  Kpi,
  KpiGrid,
  Load,
  Loading,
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
import { PAYMENT_METHODS, TRANSACTION_STATUSES } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import type { Page as List, PaymentStats, Transaction } from "../../lib/types";

const bookingLink = (row: Transaction) =>
  `/${row.bookingType === "car" ? "car-bookings" : "bookings"}/${row.bookingId}`;

const SendRefund = ({
  refund,
  onClose,
}: {
  refund: Transaction;
  onClose: () => void;
}) => {
  const { t, money, label } = useI18n();
  const save = useSave(() => api.post(`/payments/refunds/${refund._id}/sent`), {
    done: t("Refund marked as sent", "تم تسجيل تحويل المبلغ المسترد"),
    onDone: onClose,
  });
  return (
    <Dialog
      title={t("Refund", "رد المبلغ")}
      subtitle={
        <>
          {refund.guestName} · <Ltr>{refund.bookingNumber}</Ltr>
        </>
      }
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("I sent the money", "تم تحويل المبلغ")}
      busy={save.isPending}
    >
      <Row label={t("Refund amount", "المبلغ المسترد")} strong>
        {money(refund.amount)}
      </Row>
      {refund.method && (
        <Row label={t("Guest paid with", "وسيلة دفع الضيف")}>
          {label(PAYMENT_METHODS[refund.method])}
        </Row>
      )}
      <Notice tone="warning">
        {t(
          "This only records the transfer. Send the money to the guest first, then press the button.",
          "هذا الإجراء يسجّل التحويل فقط. حوّل المبلغ إلى الضيف أولًا ثم اضغط الزر.",
        )}
      </Notice>
    </Dialog>
  );
};

const Payments = () => {
  const { t, money, number, moment, label, range, count } = useI18n();
  const { can } = useAuth();
  const [sending, setSending] = useState<Transaction | null>(null);
  const { tab, q, page, set, setPage, ...period } = useListState({
    tab: "all",
    q: "",
    ...PERIOD,
  });
  const ready = isReady(period);
  const query = useGet<
    List<"transactions", Transaction> & {
      period: { from: string; to: string };
      stats: PaymentStats;
    }
  >("/payments", { tab, q, page, ...periodParams(period) }, ready);
  const canOpen = can("bookings:manage", "refunds:approve");
  const booking = (row: Transaction) =>
    canOpen ? (
      <Link
        to={bookingLink(row)}
        className="underline-offset-4 hover:underline"
      >
        <Ltr>{row.bookingNumber}</Ltr>
      </Link>
    ) : (
      <Ltr>{row.bookingNumber}</Ltr>
    );
  const send = (row: Transaction) =>
    row.status === "refund_pending" &&
    can("refunds:approve") && (
      <Button small onClick={() => setSending(row)}>
        {t("Mark as sent", "تسجيل التحويل")}
      </Button>
    );
  const amount = (row: Transaction) => (
    <span className="font-medium">
      {row.kind === "refund" && "− "}
      {money(row.amount)}
    </span>
  );
  return (
    <Page
      title={t("Payments and refunds", "المدفوعات والاسترداد")}
      subtitle={t(
        "Every transaction of the app's bookings",
        "كل العمليات الخاصة بحجوزات التطبيق",
      )}
    >
      <Toolbar>
        <PeriodPicker value={period} onChange={set} />
        <Actions>
          {ready && (
            <ExportButton
              path="/reports/payments.xlsx"
              params={periodParams(period)}
            >
              {t("Export payments", "تصدير كشف المدفوعات")}
            </ExportButton>
          )}
        </Actions>
      </Toolbar>
      {query.data && (
        <KpiGrid>
          <Kpi
            icon="wallet"
            label={t("Total collected", "إجمالي المحصّل")}
            value={money(query.data.stats.collected.amount)}
            note={t(
              `${number(query.data.stats.collected.count)} payments`,
              `عدد العمليات ${number(query.data.stats.collected.count)}`,
            )}
          />
          <Kpi
            icon="refresh"
            label={t("Refunded", "المبالغ المستردة")}
            value={money(query.data.stats.refunded.amount)}
            note={count(query.data.stats.refunded.count, "refund")}
          />
          <Kpi
            icon="chart"
            label={t("Net revenue", "صافي الإيراد")}
            value={money(query.data.stats.netRevenue)}
          />
          <Kpi
            icon="clock"
            label={t("Refund awaiting approval", "استرداد قيد الموافقة")}
            value={money(query.data.stats.awaitingApproval.amount)}
            note={
              query.data.stats.refundsToSend.count > 0
                ? t(
                    `${money(query.data.stats.refundsToSend.amount)} approved, to send`,
                    `${money(query.data.stats.refundsToSend.amount)} بانتظار التحويل`,
                  )
                : count(query.data.stats.awaitingApproval.count, "request")
            }
          />
        </KpiGrid>
      )}
      <Toolbar>
        <Pills
          value={tab}
          onChange={(next) => set({ tab: next })}
          options={[
            { value: "all", label: t("All transactions", "كل العمليات") },
            { value: "successful", label: t("Successful", "ناجحة") },
            { value: "pending", label: t("Pending", "معلّقة") },
            { value: "refunds", label: t("Refunds", "استرداد") },
          ]}
        />
        <TextField
          label={t("Search", "بحث")}
          type="search"
          value={q}
          onChange={(next) => set({ q: next })}
          placeholder={t(
            "Transaction, booking or guest",
            "رقم العملية أو الحجز أو الضيف",
          )}
          className="lg:w-72"
        />
      </Toolbar>
      {ready || query.data ? (
        <Load query={query}>
          {({ transactions, total, pages, period: shown }) => (
            <div className="flex flex-col gap-4">
              <Table
                rows={transactions}
                id={(row) => `${row.kind}-${row.number ?? row.bookingId}`}
                minWidth={980}
                columns={[
                  {
                    title: t("Transaction", "رقم العملية"),
                    width: "100px",
                    cell: (row) => (
                      <span className="font-medium">
                        {row.number ? <Ltr>{row.number}</Ltr> : "–"}
                      </span>
                    ),
                  },
                  {
                    title: t("Guest", "الضيف"),
                    width: "1fr",
                    cell: (row) => row.guestName,
                  },
                  {
                    title: t("Booking", "الحجز"),
                    width: "1.2fr",
                    cell: (row) => (
                      <>
                        {booking(row)}
                        <span className="block text-caption text-muted">
                          {row.unit}
                        </span>
                      </>
                    ),
                  },
                  {
                    title: t("Paid with", "وسيلة الدفع"),
                    width: "110px",
                    cell: (row) =>
                      row.method ? label(PAYMENT_METHODS[row.method]) : "–",
                  },
                  {
                    title: t("Date", "التاريخ"),
                    width: "140px",
                    cell: (row) => moment(row.at),
                  },
                  {
                    title: t("Amount", "المبلغ"),
                    width: "115px",
                    cell: amount,
                  },
                  {
                    title: t("Status", "الحالة"),
                    width: "150px",
                    cell: (row) => (
                      <span className="flex flex-col items-start gap-2">
                        <StatusBadge
                          status={TRANSACTION_STATUSES[row.status]}
                        />
                        {send(row)}
                      </span>
                    ),
                  },
                ]}
                card={(row) => (
                  <>
                    <CardLines
                      title={row.guestName}
                      badge={
                        <StatusBadge
                          status={TRANSACTION_STATUSES[row.status]}
                        />
                      }
                      line={
                        <>
                          {booking(row)} · {row.unit}
                        </>
                      }
                      start={moment(row.at)}
                      end={amount(row)}
                      foot={row.number && <Ltr>{row.number}</Ltr>}
                    />
                    {send(row)}
                  </>
                )}
                empty={
                  <Empty>
                    {t(
                      `Nothing from ${range(shown.from, shown.to)}`,
                      `لا توجد عمليات في الفترة ${range(shown.from, shown.to)}`,
                    )}
                  </Empty>
                }
              />
              {total > 0 && (
                <Pagination
                  {...{ page, pages, total }}
                  shown={transactions.length}
                  size={10}
                  onChange={setPage}
                />
              )}
            </div>
          )}
        </Load>
      ) : (
        <Loading />
      )}
      {sending && (
        <SendRefund refund={sending} onClose={() => setSending(null)} />
      )}
    </Page>
  );
};

export default Payments;
