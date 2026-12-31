import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button, IconButton } from "../components/Button";
import { Dialog } from "../components/Dialog";
import { ExportButton } from "../components/ExportButton";
import { SelectField, TextField } from "../components/fields";
import { Actions, Empty, Load, Row, Thumb, Toolbar } from "../components/ui";
import { Page } from "../layout/Page";
import { api } from "../lib/api";
import { useGet, useSave } from "../lib/data";
import { addDays, daysBetween, listDays, today } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { BLOCK_REASONS } from "../lib/labels";
import { useOptions } from "../lib/options";
import { useIsPhone } from "../lib/useIsPhone";
import type {
  BlockReason,
  Calendar as Data,
  CalendarEntry,
} from "../lib/types";

type Apartment = Data["apartments"][number];

const COLOURS = {
  app: "bg-ink text-white",
  website: "bg-info text-white",
  pending: "bg-warning-soft text-warning border border-warning",
  maintenance: "bg-line-strong text-ink",
};
const colour = (entry: CalendarEntry): keyof typeof COLOURS =>
  entry.type === "block"
    ? entry.status === "website_booking"
      ? "website"
      : "maintenance"
    : entry.type === "booking" && entry.status === "confirmed"
      ? "app"
      : "pending";

const BlockDialog = ({
  apartments,
  apartmentId = "",
  from = "",
  onClose,
}: {
  apartments: Apartment[];
  apartmentId?: string;
  from?: string;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [form, setForm] = useState({
    apartmentId,
    from,
    to: from && addDays(from, 1),
    reason: "maintenance" as BlockReason,
    note: "",
  });
  const set = (next: Partial<typeof form>) => setForm({ ...form, ...next });
  const save = useSave(() => api.post("/calendar/blocks", form), {
    done: t("Dates blocked", "تم إغلاق التواريخ"),
    onDone: onClose,
  });
  return (
    <Dialog
      title={t("Block dates", "إغلاق تواريخ")}
      subtitle={t(
        "The apartment won't show in search during this period",
        "لن تظهر الشقة في نتائج البحث خلال هذه الفترة",
      )}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Block dates", "إغلاق التواريخ")}
      busy={save.isPending}
    >
      <SelectField
        label={t("Apartment", "الشقة")}
        value={form.apartmentId}
        onChange={(value) => set({ apartmentId: value })}
        placeholder={t("Choose apartment", "اختر الشقة")}
        options={apartments.map(({ _id, title }) => ({
          value: _id,
          label: title,
        }))}
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label={t("From", "من")}
          type="date"
          value={form.from}
          onChange={(value) =>
            set({
              from: value,
              ...(value && form.to <= value && { to: addDays(value, 1) }),
            })
          }
          required
        />
        <TextField
          label={t("Free again on", "متاحة مجددًا في")}
          type="date"
          min={form.from && addDays(form.from, 1)}
          value={form.to}
          onChange={(to) => set({ to })}
          required
        />
      </div>
      <SelectField
        label={t("Reason", "السبب")}
        value={form.reason}
        onChange={(reason) => set({ reason })}
        options={useOptions<BlockReason>(BLOCK_REASONS)}
      />
      <TextField
        label={t("Note (optional)", "ملاحظة (اختياري)")}
        value={form.note}
        onChange={(note) => set({ note })}
        maxLength={500}
      />
    </Dialog>
  );
};

const BlockDetails = ({
  block,
  apartment,
  onClose,
}: {
  block: CalendarEntry;
  apartment: Apartment;
  onClose: () => void;
}) => {
  const { t, label, longDay } = useI18n();
  const remove = useSave(() => api.delete(`/calendar/blocks/${block._id}`), {
    done: t("The dates are free again", "التواريخ متاحة مجددًا"),
    onDone: onClose,
  });
  return (
    <Dialog
      title={label(BLOCK_REASONS[block.status as BlockReason])}
      subtitle={apartment.title}
      onClose={onClose}
      onSubmit={() => remove.mutate()}
      submit={t("Open the dates", "فتح التواريخ")}
      danger
      busy={remove.isPending}
    >
      <Row label={t("From", "من")}>{longDay(block.from)}</Row>
      <Row label={t("Free again on", "متاحة مجددًا في")}>
        {longDay(block.to)}
      </Row>
      {block.label && <Row label={t("Note", "ملاحظة")}>{block.label}</Row>}
    </Dialog>
  );
};

const Legend = () => {
  const { t } = useI18n();
  const items = [
    ["app", t("Confirmed in app", "مؤكد من التطبيق")],
    ["website", t("Confirmed on website", "مؤكد من الموقع")],
    ["pending", t("Pending", "معلّق")],
    ["maintenance", t("Blocked", "مغلق")],
  ] as const;
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-muted">
      {items.map(([key, text]) => (
        <span key={key} className="inline-flex items-center gap-2">
          <span className={`size-3.5 rounded-[4px] ${COLOURS[key]}`} />
          {text}
        </span>
      ))}
    </div>
  );
};

type Open =
  | { type: "new"; apartmentId?: string; from?: string }
  | { type: "block"; block: CalendarEntry; apartment: Apartment };

const Grid = ({
  data,
  days,
  onOpen,
}: {
  data: Data;
  days: string[];
  onOpen: (open: Open) => void;
}) => {
  const { t, label, dayName, day } = useI18n();
  const navigate = useNavigate();
  const [first] = days;
  const text = (entry: CalendarEntry) =>
    entry.type === "block"
      ? label(BLOCK_REASONS[entry.status as BlockReason])
      : entry.type === "change"
        ? t(`${entry.label} · change`, `${entry.label} · تعديل`)
        : entry.status === "cancelling"
          ? t(`${entry.label} · cancelling`, `${entry.label} · طلب إلغاء`)
          : entry.status === "awaiting_payment"
            ? t(`${entry.label} · unpaid`, `${entry.label} · بانتظار الدفع`)
            : entry.label;
  const columns = {
    gridTemplateColumns: `var(--name) repeat(${days.length}, minmax(var(--day), 1fr))`,
  };
  return (
    <div className="overflow-x-auto rounded-lg border border-line [--day:36px] [--name:112px] lg:[--day:56px] lg:[--name:220px]">
      <div
        className="grid w-max min-w-full border-b border-line bg-subtle"
        style={columns}
      >
        <span className="sticky start-0 z-10 flex items-center bg-subtle px-3 font-medium text-muted lg:px-5">
          {t("Apartment", "الشقة")}
        </span>
        {days.map((date) => (
          <span
            key={date}
            className={`flex flex-col items-center py-2 text-caption ${
              date === today() ? "font-semibold text-ink" : "text-muted"
            }`}
          >
            <span className="max-lg:text-[10px]">{dayName(date)}</span>
            <span
              className={`flex size-6 items-center justify-center rounded-full ${
                date === today() ? "bg-ink text-white" : ""
              }`}
            >
              {Number(date.slice(8))}
            </span>
          </span>
        ))}
      </div>
      {data.apartments.map((apartment) => (
        <div
          key={apartment._id}
          className="grid w-max min-w-full items-center border-b border-line last:border-b-0"
          style={columns}
        >
          <div className="sticky start-0 z-10 row-start-1 flex h-16 items-center gap-3 border-e border-line bg-white px-3 lg:px-5">
            <Thumb src={apartment.cover} className="size-10 max-lg:hidden" />
            <span className="min-w-0">
              <span className="block truncate font-medium">
                {apartment.title}
              </span>
              <span className="block truncate text-caption text-muted">
                {apartment.areaName}
              </span>
            </span>
          </div>
          {days.map((date, index) => (
            <button
              key={date}
              type="button"
              aria-label={t(
                `Block ${day(date)} in ${apartment.title}`,
                `إغلاق ${day(date)} في ${apartment.title}`,
              )}
              style={{ gridColumn: index + 2 }}
              className="row-start-1 h-16 border-e border-line last:border-e-0 hover:bg-subtle"
              onClick={() =>
                onOpen({ type: "new", apartmentId: apartment._id, from: date })
              }
            />
          ))}
          {apartment.entries.map((entry) => {
            const start = Math.max(0, daysBetween(first, entry.from));
            const end = Math.min(days.length, daysBetween(first, entry.to));
            if (end <= start) return null;
            return (
              <button
                key={entry._id}
                type="button"
                title={text(entry)}
                style={{ gridColumn: `${start + 2} / ${end + 2}` }}
                className={`row-start-1 mx-0.5 h-9 min-w-0 truncate rounded-sm px-2 text-caption font-medium ${COLOURS[colour(entry)]}`}
                onClick={() =>
                  entry.type === "block"
                    ? onOpen({ type: "block", block: entry, apartment })
                    : void navigate(
                        entry.type === "change"
                          ? `/changes?tab=${entry.status === "pending" ? "pending" : "approved"}`
                          : `/bookings/${entry._id}`,
                      )
                }
              >
                {text(entry)}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const Calendar = () => {
  const { t, range } = useI18n();
  const phone = useIsPhone();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState<Open | null>(null);
  const size = phone ? 7 : 16;
  const from = params.get("from") ?? today();
  const to = addDays(from, size);
  const move = (day: string) =>
    setParams(day === today() ? {} : { from: day }, { replace: true });
  const query = useGet<Data>("/calendar", { from, to });
  return (
    <Page
      title={t("Calendar", "التقويم والتوافر")}
      subtitle={t(
        "App and website bookings together, so nothing is double-booked",
        "يشمل حجوزات التطبيق والموقع لمنع الحجز المزدوج",
      )}
    >
      <Toolbar>
        <div className="flex items-center gap-2 max-lg:justify-between">
          <IconButton
            icon="chevron-left"
            label={t("Earlier", "السابق")}
            onClick={() => move(addDays(from, -size))}
          />
          <strong className="min-w-32 text-center text-action">
            {range(from, addDays(to, -1))}
          </strong>
          <IconButton
            icon="chevron-right"
            label={t("Later", "التالي")}
            onClick={() => move(to)}
          />
          <Button
            small
            disabled={from === today()}
            onClick={() => move(today())}
          >
            {t("Today", "اليوم")}
          </Button>
        </div>
        <Actions>
          <ExportButton
            path="/reports/occupancy.pdf"
            params={{ period: "custom", from, to: addDays(to, -1) }}
          >
            {t("Export calendar", "تصدير التقويم")}
          </ExportButton>
          <Button
            variant="primary"
            icon="plus"
            onClick={() => setOpen({ type: "new" })}
          >
            {t("Block dates", "إغلاق تواريخ")}
          </Button>
        </Actions>
      </Toolbar>
      <Legend />
      <Load query={query}>
        {(data) => (
          <>
            {data.apartments.length ? (
              <Grid
                data={data}
                days={listDays(data.from, data.to)}
                onOpen={setOpen}
              />
            ) : (
              <Empty>{t("No apartments yet", "لا توجد شقق بعد")}</Empty>
            )}
            {open?.type === "new" && (
              <BlockDialog
                {...open}
                apartments={data.apartments}
                onClose={() => setOpen(null)}
              />
            )}
          </>
        )}
      </Load>
      {open?.type === "block" && (
        <BlockDetails {...open} onClose={() => setOpen(null)} />
      )}
    </Page>
  );
};

export default Calendar;
