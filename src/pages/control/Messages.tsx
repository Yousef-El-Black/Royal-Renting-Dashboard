import { useState } from "react";
import { Button } from "../../components/Button";
import { ContentForm } from "../../components/ContentForm";
import { LocalFields, TextField, ToggleRow } from "../../components/fields";
import { MessageFields } from "../../components/MessageFields";
import { ConfirmDialog } from "../../components/ReasonDialog";
import { TokenBar } from "../../components/TokenBar";
import { Actions, Card, Load } from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { MESSAGES } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import { fieldTokens, sentWhen } from "../../lib/messages";
import type { Message, Rules } from "../../lib/types";
import { useUnsaved } from "../../lib/useUnsaved";

type WithEmail = Message & { email: NonNullable<Message["email"]> };

const Editor = ({ message }: { message: WithEmail }) => {
  const { t, label, lang } = useI18n();
  const [email, setEmail] = useState(message.email);
  const [restoring, setRestoring] = useState(false);
  const path = `/notifications/messages/${message.key}`;
  const dirty = JSON.stringify(email) !== JSON.stringify(message.email);
  useUnsaved(dirty);
  const save = useSave(() => api.patch<WithEmail>(path, { email }), {
    done: t("Saved and live", "تم الحفظ والنشر"),
    onDone: (answer) => setEmail(answer.email),
  });
  const restore = useSave(() => api.delete<WithEmail>(path), {
    done: t("Original text restored", "تمت استعادة النص الأصلي"),
    onDone: (answer) => {
      setEmail(answer.email);
      setRestoring(false);
    },
  });
  const test = useSave(() => api.post(`${path}/test`, { language: lang }), {
    done: t("Test sent to your email", "أُرسلت التجربة إلى بريدك"),
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <Card title={label(MESSAGES[message.key]) || message.key}>
        {message.key !== "sign_in_code" && (
          <ToggleRow
            label={t("Send this email", "إرسال هذه الرسالة")}
            checked={email.on}
            onChange={(on) => setEmail({ ...email, on })}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <MessageFields
            label={{ en: "Subject", ar: "عنوان الرسالة" }}
            value={email.subject}
            onChange={(subject) => setEmail({ ...email, subject })}
          />
          <MessageFields
            label={{ en: "Message", ar: "نص الرسالة" }}
            rows={8}
            value={email.body}
            onChange={(body) => setEmail({ ...email, body })}
          />
        </div>
        <TokenBar
          title={t("Filled in automatically", "حقول تُملأ تلقائيًا")}
          tokens={fieldTokens(message, lang)}
        />
        <Actions>
          <Button
            type="submit"
            variant="primary"
            disabled={!dirty}
            busy={save.isPending}
          >
            {t("Save and publish", "حفظ ونشر")}
          </Button>
          <Button
            icon="mail"
            disabled={dirty}
            busy={test.isPending}
            onClick={() => test.mutate()}
          >
            {t("Send a test to my email", "إرسال تجربة إلى بريدي")}
          </Button>
          <Button variant="text" onClick={() => setRestoring(true)}>
            {t("Restore original", "استعادة النص الأصلي")}
          </Button>
        </Actions>
      </Card>
      {restoring && (
        <ConfirmDialog
          title={t("Restore original", "استعادة النص الأصلي")}
          text={t(
            "Your changes to this message are lost, both its email and its app notification.",
            "ستفقد تعديلاتك على هذه الرسالة، في البريد وفي إشعار التطبيق.",
          )}
          submit={t("Restore", "استعادة")}
          busy={restore.isPending}
          onClose={() => setRestoring(false)}
          onSubmit={() => restore.mutate()}
        />
      )}
    </form>
  );
};

const Sender = () => {
  const { t } = useI18n();
  return (
    <Card
      title={t("Sender and WhatsApp", "المُرسل وواتساب")}
      note={t(
        "The name guests see, and the first words of a chat",
        "الاسم الذي يظهر للضيف، والجملة التي تبدأ بها المحادثة",
      )}
    >
      <ContentForm
        name="messaging"
        live
        save={t("Save and publish", "حفظ ونشر")}
      >
        {(value, set) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t("Sender name", "اسم المُرسل")}
                value={value.senderName}
                onChange={(senderName) => set({ ...value, senderName })}
                maxLength={60}
                required
              />
              <TextField
                label={t(
                  "Replies go to (optional)",
                  "الردود تصل إلى (اختياري)",
                )}
                type="email"
                dir="ltr"
                value={value.replyTo}
                onChange={(replyTo) => set({ ...value, replyTo })}
              />
            </div>
            <ToggleRow
              label={t("WhatsApp opening message", "رسالة بدء محادثة واتساب")}
              note={t("From the contact button", "من زر التواصل")}
              checked={value.whatsapp.on}
              onChange={(on) =>
                set({ ...value, whatsapp: { ...value.whatsapp, on } })
              }
            />
            {value.whatsapp.on && (
              <div className="grid gap-4 sm:grid-cols-2">
                <LocalFields
                  label={{ en: "Message", ar: "نص الرسالة" }}
                  rows={2}
                  value={value.whatsapp.message}
                  onChange={(message) =>
                    set({ ...value, whatsapp: { ...value.whatsapp, message } })
                  }
                />
              </div>
            )}
          </>
        )}
      </ContentForm>
    </Card>
  );
};

const SENDER = "sender";

const Messages = () => {
  const i18n = useI18n();
  const { t, label } = i18n;
  const { message: open, set } = useListState({ message: "booking_confirmed" });
  const query = useGet<Message[]>("/notifications/messages");
  const { data: rules } = useGet<Rules>("/booking-rules");
  return (
    <Page
      title={t("Email and WhatsApp", "رسائل البريد وواتساب")}
      subtitle={t(
        "Messages guests get outside the app",
        "الرسائل التي تصل إلى الضيف خارج التطبيق",
      )}
    >
      <Load query={query}>
        {(messages) => {
          const list = messages.filter(
            (item): item is WithEmail => item.email !== null,
          );
          const message = list.find(({ key }) => key === open);
          const items = [
            ...list.map(({ key, email }) => ({
              key,
              name: label(MESSAGES[key]) || key,
              note: email.on
                ? `${t("Email", "بريد")} · ${sentWhen(key, i18n, rules)}`
                : t("Off", "متوقفة"),
            })),
            {
              key: SENDER,
              name: t("Sender and WhatsApp", "المُرسل وواتساب"),
              note: t(
                "WhatsApp · From the contact button",
                "واتساب · من زر التواصل",
              ),
            },
          ];
          return (
            <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-5">
              <div className="no-scrollbar flex gap-2 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4 lg:flex-col">
                {items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={item.key === open}
                    onClick={() => set({ message: item.key })}
                    className={`shrink-0 rounded-lg border bg-white px-4 py-3 text-start max-lg:max-w-60 ${
                      item.key === open
                        ? "border-ink"
                        : "border-line hover:border-line-strong"
                    }`}
                  >
                    <span className="block font-medium">{item.name}</span>
                    <span className="block text-caption text-muted">
                      {item.note}
                    </span>
                  </button>
                ))}
              </div>
              <div className="min-w-0">
                {message ? (
                  <Editor key={message.key} message={message} />
                ) : (
                  <Sender />
                )}
              </div>
            </div>
          );
        }}
      </Load>
    </Page>
  );
};

export default Messages;
