import { useState } from "react";
import { useLocation } from "react-router";
import logo from "../../assets/logo.png";
import { Button, IconButton } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import {
  emptyText,
  LocalFields,
  SelectField,
  TextField,
  Toggle,
} from "../../components/fields";
import { MessageFields } from "../../components/MessageFields";
import { Phone } from "../../components/Phone";
import { ConfirmDialog } from "../../components/ReasonDialog";
import { CardLines, Table } from "../../components/Table";
import { TokenBar } from "../../components/TokenBar";
import {
  Badge,
  Card,
  Empty,
  Load,
  Pagination,
  Pills,
  Row,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { cairoLocal, cairoMoment } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { MESSAGES } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import { fieldTokens, sentWhen } from "../../lib/messages";
import type {
  Campaign,
  GuestRow,
  LocalText,
  Message,
  Page as List,
  Rules,
} from "../../lib/types";

type Chosen = [id: string, name: string][];

const GuestPicker = ({
  chosen,
  onChange,
}: {
  chosen: Chosen;
  onChange: (chosen: Chosen) => void;
}) => {
  const { t } = useI18n();
  const { can } = useAuth();
  const [q, setQ] = useState("");
  const search = q.trim();
  const { data } = useGet<List<"guests", GuestRow>>(
    "/guests/manage",
    { q: search },
    search.length > 1 && can("bookings:manage"),
  );
  const found = search.length > 1 ? (data?.guests ?? []) : [];
  return (
    <div className="flex flex-col gap-3">
      {can("bookings:manage") && (
        <TextField
          label={t("Add guests", "إضافة ضيوف")}
          type="search"
          value={q}
          onChange={setQ}
          placeholder={t("Name, email or phone", "الاسم أو البريد أو الهاتف")}
        />
      )}
      {found
        .filter(({ _id }) => !chosen.some(([id]) => id === _id))
        .slice(0, 5)
        .map((guest) => (
          <button
            key={guest._id}
            type="button"
            onClick={() => {
              onChange([...chosen, [guest._id, guest.fullName || guest.email]]);
              setQ("");
            }}
            className="rounded-sm border border-line px-3 py-2 text-start hover:bg-subtle"
          >
            {guest.fullName}{" "}
            <span className="text-caption text-muted">{guest.email}</span>
          </button>
        ))}
      <div className="flex flex-wrap gap-2">
        {chosen.map(([id, name]) => (
          <span
            key={id}
            className="inline-flex items-center gap-1 rounded-full bg-surface ps-3"
          >
            {name}
            <IconButton
              icon="close"
              label={t(`Remove ${name}`, `إزالة ${name}`)}
              className="size-8! rounded-full!"
              onClick={() => onChange(chosen.filter(([other]) => other !== id))}
            />
          </span>
        ))}
        {!chosen.length && (
          <p className="text-muted">
            {t("No guests chosen yet", "لم تختر أي ضيف بعد")}
          </p>
        )}
      </div>
    </div>
  );
};

const Preview = ({ title, body }: { title: LocalText; body: LocalText }) => {
  const { t, pick } = useI18n();
  return (
    <Phone className="justify-start bg-line">
      <div className="mt-6 flex flex-col gap-2 rounded-md bg-white p-3">
        <div className="flex items-center justify-between text-muted">
          <img src={logo} alt="Royal Rent" className="h-5" />
          <span>{t("Now", "الآن")}</span>
        </div>
        <strong className="text-body break-words">
          {pick(title) || t("Title", "عنوان الإشعار")}
        </strong>
        <span className="break-words whitespace-pre-line">
          {pick(body) || t("Message", "نص الإشعار")}
        </span>
      </div>
    </Phone>
  );
};

const NewCampaign = ({ onDone }: { onDone: () => void }) => {
  const { t, count, moment } = useI18n();
  const sent = (useLocation().state as { guests?: Chosen } | null)?.guests;
  const [guests, setGuests] = useState<Chosen>(sent ?? []);
  const [confirming, setConfirming] = useState(false);
  const [form, setForm] = useState({
    title: emptyText(),
    body: emptyText(),
    audience: (sent?.length ? "selected" : "offers") as Campaign["audience"],
    screen: "home",
    apartmentId: "",
    later: false,
    at: "",
  });
  const set = (next: Partial<typeof form>) => setForm({ ...form, ...next });
  const languages = Object.keys(form.title).filter((code) => form.title[code]);
  const reach = useGet<{ guests: number }>(
    "/notifications/audience",
    {
      audience: form.audience,
      language: languages.join(",") || "both",
    },
    form.audience !== "selected",
  );
  const apartments = useGet<List<"apartments", { _id: string; title: string }>>(
    "/apartments",
    { limit: 50 },
    form.screen === "apartment",
  );
  const total =
    form.audience === "selected" ? guests.length : reach.data?.guests;
  const save = useSave(
    () =>
      api.post("/notifications/campaigns", {
        title: form.title,
        body: form.body,
        audience: form.audience,
        guestIds: guests.map(([id]) => id),
        opens: {
          screen: form.screen,
          ...(form.screen === "apartment" && { id: form.apartmentId }),
        },
        ...(form.later && { sendAt: cairoMoment(form.at) }),
      }),
    {
      done: form.later
        ? t("Notification scheduled", "تمت جدولة الإشعار")
        : t("Notification on its way", "جارٍ إرسال الإشعار"),
      onDone,
    },
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setConfirming(true);
      }}
      className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5"
    >
      <Card title={t("New notification", "إشعار جديد")}>
        <SelectField
          label={t("Send to", "إرسال إلى")}
          value={form.audience}
          onChange={(audience) => set({ audience })}
          options={[
            {
              value: "offers",
              label: t(
                "Everyone who accepts offers",
                "كل من وافق على استلام العروض",
              ),
            },
            {
              value: "upcoming",
              label: t("Guests with an upcoming booking", "من لديهم حجز قادم"),
            },
            { value: "selected", label: t("Chosen guests", "ضيوف محددون") },
          ]}
          hint={
            total !== undefined &&
            t(
              `Reaches ${count(total, "guest")}`,
              `يصل إلى ${count(total, "guest")}`,
            )
          }
        />
        {form.audience === "selected" && (
          <GuestPicker chosen={guests} onChange={setGuests} />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <LocalFields
            label={{ en: "Title", ar: "عنوان الإشعار" }}
            value={form.title}
            onChange={(title) => set({ title })}
          />
          <LocalFields
            label={{ en: "Message", ar: "نص الإشعار" }}
            rows={4}
            value={form.body}
            onChange={(body) => set({ body })}
          />
        </div>
        <p className="text-caption text-muted">
          {t(
            "Each guest gets it in the language of their app. Leave a language empty to skip its guests.",
            "يصل الإشعار إلى كل ضيف بلغة تطبيقه. اترك لغة فارغة إذا كنت لا تريد الإرسال لأصحابها.",
          )}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label={t("When tapped, open", "عند الضغط يفتح")}
            value={form.screen}
            onChange={(screen) => set({ screen })}
            options={[
              { value: "home", label: t("Home screen", "الشاشة الرئيسية") },
              { value: "search", label: t("Apartment search", "البحث عن شقة") },
              { value: "apartment", label: t("One apartment", "شقة محددة") },
              { value: "cars", label: t("Cars", "السيارات") },
            ]}
          />
          {form.screen === "apartment" && (
            <SelectField
              label={t("Apartment", "الشقة")}
              value={form.apartmentId}
              onChange={(apartmentId) => set({ apartmentId })}
              placeholder={t("Choose apartment", "اختر الشقة")}
              options={(apartments.data?.apartments ?? []).map((item) => ({
                value: item._id,
                label: item.title,
              }))}
              required
            />
          )}
        </div>
        <Pills
          value={form.later ? "later" : "now"}
          onChange={(value) => set({ later: value === "later" })}
          options={[
            { value: "now", label: t("Send now", "إرسال الآن") },
            { value: "later", label: t("Schedule", "جدولة الإشعار") },
          ]}
        />
        {form.later && (
          <TextField
            label={t("Day and time", "اليوم والوقت")}
            type="datetime-local"
            min={cairoLocal(new Date().toISOString())}
            value={form.at}
            onChange={(at) => set({ at })}
            hint={t("Cairo time", "بتوقيت القاهرة")}
            required
          />
        )}
        <Button
          type="submit"
          variant="primary"
          icon="bell"
          className="self-start"
          disabled={
            !languages.length ||
            (form.audience === "selected" && !guests.length)
          }
        >
          {form.later
            ? t("Schedule", "جدولة الإشعار")
            : t("Send notification", "إرسال الإشعار")}
        </Button>
      </Card>
      <Preview title={form.title} body={form.body} />
      {confirming && (
        <ConfirmDialog
          title={
            form.later
              ? t("Schedule this notification?", "تأكيد جدولة الإشعار")
              : t("Send this notification?", "تأكيد إرسال الإشعار")
          }
          text={
            form.later
              ? t(
                  `It goes to ${count(total ?? 0, "guest")} on ${moment(cairoMoment(form.at))}. You can cancel it before then.`,
                  `سيصل إلى ${count(total ?? 0, "guest")} في ${moment(cairoMoment(form.at))}. يمكنك إلغاؤه قبل ذلك.`,
                )
              : t(
                  `It goes to ${count(total ?? 0, "guest")} now and can't be taken back.`,
                  `سيصل إلى ${count(total ?? 0, "guest")} الآن ولا يمكن التراجع عنه.`,
                )
          }
          submit={form.later ? t("Schedule", "جدولة") : t("Send", "إرسال")}
          danger={false}
          busy={save.isPending}
          onClose={() => setConfirming(false)}
          onSubmit={() =>
            save.mutate(undefined, { onError: () => setConfirming(false) })
          }
        />
      )}
    </form>
  );
};

const EditMessage = ({
  message,
  onClose,
}: {
  message: Message & { app: NonNullable<Message["app"]> };
  onClose: () => void;
}) => {
  const { t, label, lang } = useI18n();
  const [title, setTitle] = useState(message.app.title);
  const [body, setBody] = useState(message.app.body);
  const save = useSave(
    () =>
      api.patch(`/notifications/messages/${message.key}`, {
        app: { title, body },
      }),
    { done: t("Saved and live", "تم الحفظ والتطبيق"), onDone: onClose },
  );
  return (
    <Dialog
      title={label(MESSAGES[message.key]) || message.key}
      subtitle={t(
        "What shows on the guest's phone",
        "النص الذي يظهر على هاتف الضيف",
      )}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save", "حفظ")}
      busy={save.isPending}
      wide
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <MessageFields
          label={{ en: "Title", ar: "العنوان" }}
          value={title}
          onChange={setTitle}
        />
        <MessageFields
          label={{ en: "Message", ar: "النص" }}
          rows={3}
          value={body}
          onChange={setBody}
        />
      </div>
      <TokenBar
        title={t("Filled in automatically", "حقول تُملأ تلقائيًا")}
        tokens={fieldTokens(message, lang)}
      />
    </Dialog>
  );
};

const Automatic = () => {
  const i18n = useI18n();
  const { t, label } = i18n;
  const [open, setOpen] = useState<string | null>(null);
  const query = useGet<Message[]>("/notifications/messages");
  const { data: rules } = useGet<Rules>("/booking-rules");
  const save = useSave(
    ({ key, on }: { key: string; on: boolean }) =>
      api.patch(`/notifications/messages/${key}`, { app: { on } }),
    { done: t("Saved", "تم الحفظ") },
  );
  type WithApp = Message & { app: NonNullable<Message["app"]> };
  const channel = (message: Message) =>
    message.email?.on
      ? t("App and email", "التطبيق والبريد")
      : t("App", "التطبيق");
  const controls = (message: WithApp) => (
    <span className="flex items-center gap-2">
      <Toggle
        label={label(MESSAGES[message.key])}
        checked={message.app.on}
        disabled={save.isPending}
        onChange={(on) => save.mutate({ key: message.key, on })}
      />
      <IconButton
        icon="edit"
        label={t("Edit text", "تعديل النص")}
        onClick={() => setOpen(message.key)}
      />
    </span>
  );
  return (
    <Load query={query}>
      {(messages) => {
        const list = messages.filter(
          (item): item is WithApp => item.app !== null,
        );
        const message = list.find(({ key }) => key === open);
        return (
          <>
            <Table
              rows={list}
              id={(row) => row.key}
              minWidth={720}
              columns={[
                {
                  title: t("Automatic notification", "الإشعار التلقائي"),
                  width: "1fr",
                  cell: (row) => (
                    <span className="font-medium">
                      {label(MESSAGES[row.key]) || row.key}
                    </span>
                  ),
                },
                {
                  title: t("When is it sent?", "متى يُرسل؟"),
                  width: "1.4fr",
                  cell: (row) => sentWhen(row.key, i18n, rules),
                },
                {
                  title: t("Channel", "القناة"),
                  width: "130px",
                  cell: channel,
                },
                { title: t("On", "مفعّل"), width: "90px", cell: controls },
              ]}
              card={(row) => (
                <CardLines
                  title={label(MESSAGES[row.key]) || row.key}
                  badge={controls(row)}
                  start={sentWhen(row.key, i18n, rules)}
                  end={channel(row)}
                />
              )}
              empty={null}
            />
            {message && (
              <EditMessage message={message} onClose={() => setOpen(null)} />
            )}
          </>
        );
      }}
    </Load>
  );
};

const History = ({
  page,
  setPage,
}: {
  page: number;
  setPage: (page: number) => void;
}) => {
  const { t, pick, moment, count } = useI18n();
  const [cancelling, setCancelling] = useState<Campaign | null>(null);
  const query = useGet<List<"campaigns", Campaign>>(
    "/notifications/campaigns",
    { page },
  );
  const cancel = useSave(
    () => api.delete(`/notifications/campaigns/${cancelling?._id}`),
    {
      done: t("Notification cancelled", "تم إلغاء الإشعار"),
      onDone: () => setCancelling(null),
    },
  );
  const status = {
    scheduled: { tone: "warning", text: t("Scheduled", "مجدول") },
    sending: { tone: "info", text: t("Sending", "جارٍ الإرسال") },
    sent: { tone: "success", text: t("Sent", "تم الإرسال") },
    cancelled: { tone: "neutral", text: t("Cancelled", "ملغي") },
  } as const;
  const audience = {
    offers: t("Everyone who accepts offers", "كل من وافق على العروض"),
    upcoming: t("Guests with an upcoming booking", "من لديهم حجز قادم"),
    selected: t("Chosen guests", "ضيوف محددون"),
  };
  return (
    <Load query={query}>
      {({ campaigns, total, pages }) => (
        <>
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
            {campaigns.map((campaign) => (
              <Card
                key={campaign._id}
                title={pick(campaign.title)}
                action={
                  <Badge tone={status[campaign.status].tone}>
                    {status[campaign.status].text}
                  </Badge>
                }
              >
                <p>{pick(campaign.body)}</p>
                <Row label={t("Sent to", "أُرسل إلى")}>
                  {audience[campaign.audience]}
                </Row>
                <Row label={t("Time", "الموعد")}>{moment(campaign.sendAt)}</Row>
                {campaign.status === "sent" && (
                  <Row label={t("Reached", "وصل إلى")}>
                    {count(campaign.sentCount, "guest")}
                  </Row>
                )}
                <Row label={t("Written by", "كتبه")}>{campaign.createdBy}</Row>
                {campaign.status === "scheduled" && (
                  <Button
                    small
                    variant="danger"
                    className="self-start"
                    onClick={() => setCancelling(campaign)}
                  >
                    {t("Cancel it", "إلغاء الإشعار")}
                  </Button>
                )}
              </Card>
            ))}
          </div>
          {total ? (
            <Pagination
              {...{ page, pages, total }}
              shown={campaigns.length}
              size={20}
              onChange={setPage}
            />
          ) : (
            <Card>
              <Empty>{t("Nothing sent yet", "لم يُرسل أي إشعار بعد")}</Empty>
            </Card>
          )}
          {cancelling && (
            <ConfirmDialog
              title={t("Cancel this notification?", "تأكيد إلغاء الإشعار")}
              text={pick(cancelling.title)}
              submit={t("Cancel it", "إلغاء الإشعار")}
              busy={cancel.isPending}
              onClose={() => setCancelling(null)}
              onSubmit={() => cancel.mutate()}
            />
          )}
        </>
      )}
    </Load>
  );
};

const Notifications = () => {
  const { t } = useI18n();
  const { tab, page, set, setPage } = useListState({ tab: "new" });
  return (
    <Page
      title={t("Notifications", "الإشعارات")}
      subtitle={t(
        "What reaches guests inside the app",
        "الرسائل التي تصل إلى الضيف داخل التطبيق",
      )}
    >
      <Pills
        value={tab}
        onChange={(next) => set({ tab: next })}
        options={[
          { value: "new", label: t("New notification", "إشعار جديد") },
          { value: "automatic", label: t("Automatic", "الإشعارات التلقائية") },
          { value: "history", label: t("History", "السجل") },
        ]}
      />
      {tab === "automatic" ? (
        <Automatic />
      ) : tab === "history" ? (
        <History page={page} setPage={setPage} />
      ) : (
        <NewCampaign onDone={() => set({ tab: "history" })} />
      )}
    </Page>
  );
};

export default Notifications;
