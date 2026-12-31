import { useState } from "react";
import { Button, IconButton } from "../../components/Button";
import { ContentForm } from "../../components/ContentForm";
import {
  emptyText,
  LocalFields,
  SelectField,
  Toggle,
  ToggleRow,
} from "../../components/fields";
import { TokenBar } from "../../components/TokenBar";
import { Card, Empty, MoveButtons, Pills } from "../../components/ui";
import { Page } from "../../layout/Page";
import { useGet } from "../../lib/data";
import { cairoDay } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { FAQ_SECTIONS } from "../../lib/labels";
import { move, removeAt, replaceAt } from "../../lib/list";
import { useListState } from "../../lib/listState";
import { useOptions } from "../../lib/options";
import { RULE_FIELDS, type RuleKey } from "../../lib/rules";
import type { FaqSection } from "../../lib/types";

// The values of "Times and rules" that a text can use.
const RuleTokens = () => {
  const { t, lang, label } = useI18n();
  const { data } = useGet<{ token: string; ar: string; en: string }[]>(
    "/content/rule-values",
  );
  if (!data?.length) return null;
  return (
    <TokenBar
      title={t("Values from Times and rules", "قيم من الأوقات والقواعد")}
      tokens={data.map((item) => ({
        token: item.token,
        label: `${label(RULE_FIELDS.get(item.token as RuleKey)?.name) || item.token}: ${item[lang]}`,
      }))}
    />
  );
};

const Questions = ({ tabs }: { tabs: React.ReactNode }) => {
  const { t, pick, label } = useI18n();
  const sections = useOptions<FaqSection>(FAQ_SECTIONS);
  const [open, setOpen] = useState(0);
  return (
    <ContentForm name="faq" tabs={tabs}>
      {(questions, set) => {
        const question = questions[open];
        return (
          <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
            <Card
              title={t("Frequently asked questions", "الأسئلة الشائعة")}
              action={
                <Button
                  small
                  icon="plus"
                  onClick={() => {
                    set([
                      ...questions,
                      {
                        visible: true,
                        section: "booking",
                        question: emptyText(),
                        answer: emptyText(),
                      },
                    ]);
                    setOpen(questions.length);
                  }}
                >
                  {t("Add question", "إضافة سؤال")}
                </Button>
              }
            >
              <ul className="divide-y divide-line">
                {questions.map((item, index) => (
                  <li key={index} className="flex items-center gap-2 py-2.5">
                    <button
                      type="button"
                      aria-pressed={index === open}
                      onClick={() => setOpen(index)}
                      className={`min-w-0 flex-1 rounded-sm px-2 py-1 text-start ${index === open ? "bg-surface" : ""}`}
                    >
                      <span className="block font-medium">
                        {pick(item.question) || t("New question", "سؤال جديد")}
                      </span>
                      <span className="block text-caption text-muted">
                        {t("Section", "القسم")}:{" "}
                        {label(FAQ_SECTIONS[item.section])}
                      </span>
                    </button>
                    <MoveButtons
                      index={index}
                      count={questions.length}
                      onMove={(to) => {
                        set(move(questions, index, to));
                        setOpen(to);
                      }}
                    />
                    <Toggle
                      label={t("Show this question", "إظهار السؤال")}
                      checked={item.visible}
                      onChange={(visible) =>
                        set(replaceAt(questions, index, { ...item, visible }))
                      }
                    />
                  </li>
                ))}
              </ul>
              {!questions.length && (
                <Empty>{t("No questions yet", "لا توجد أسئلة بعد")}</Empty>
              )}
            </Card>
            {question && (
              <Card
                title={t("Edit question", "تعديل السؤال")}
                action={
                  <IconButton
                    icon="trash"
                    label={t("Delete question", "حذف السؤال")}
                    onClick={() => {
                      set(removeAt(questions, open));
                      setOpen(Math.max(0, open - 1));
                    }}
                  />
                }
              >
                <SelectField
                  label={t("Section", "القسم")}
                  value={question.section}
                  onChange={(section) =>
                    set(replaceAt(questions, open, { ...question, section }))
                  }
                  options={sections}
                />
                <LocalFields
                  label={{ en: "Question", ar: "السؤال" }}
                  value={question.question}
                  onChange={(text) =>
                    set(
                      replaceAt(questions, open, {
                        ...question,
                        question: text,
                      }),
                    )
                  }
                  required
                />
                <LocalFields
                  label={{ en: "Answer", ar: "الإجابة" }}
                  rows={4}
                  value={question.answer}
                  onChange={(answer) =>
                    set(replaceAt(questions, open, { ...question, answer }))
                  }
                  required
                />
                <RuleTokens />
              </Card>
            )}
          </div>
        );
      }}
    </ContentForm>
  );
};

const Policies = ({ tabs }: { tabs: React.ReactNode }) => {
  const { t, pick, monthYear } = useI18n();
  const [open, setOpen] = useState(0);
  return (
    <ContentForm name="policies" tabs={tabs}>
      {(policies, set, data) => {
        const policy = policies.items[open];
        const change = (next: Partial<typeof policy>) =>
          set({
            ...policies,
            items: replaceAt(policies.items, open, { ...policy, ...next }),
          });
        return (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-5">
            <div className="flex flex-col gap-4 lg:gap-5">
              <Card title={t("Policies", "السياسات")}>
                <ul className="divide-y divide-line">
                  {policies.items.map((item, index) => {
                    const updated = data.published.items.find(
                      ({ key }) => key === item.key,
                    )?.updatedAt;
                    return (
                      <li key={item.key} className="py-1.5">
                        <button
                          type="button"
                          aria-pressed={index === open}
                          onClick={() => setOpen(index)}
                          className={`w-full rounded-sm px-2 py-1.5 text-start ${index === open ? "bg-surface" : ""}`}
                        >
                          <span className="block font-medium">
                            {pick(item.title)}
                          </span>
                          <span className="block text-caption text-muted">
                            {!pick(item.body)
                              ? t(
                                  "Empty, so the app hides it",
                                  "فارغة، لذلك لا تظهر في التطبيق",
                                )
                              : updated
                                ? t(
                                    `Last updated ${monthYear(cairoDay(updated))}`,
                                    `آخر تحديث: ${monthYear(cairoDay(updated))}`,
                                  )
                                : t("Original text", "النص الأصلي")}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Card>
              <Card title={t("When policies change", "عند تغيير السياسات")}>
                <ToggleRow
                  label={t(
                    "Ask guests to accept again",
                    "طلب موافقة الضيف من جديد",
                  )}
                  note={t(
                    "New policies apply to future bookings only.",
                    "تُطبّق السياسة الجديدة على الحجوزات القادمة فقط.",
                  )}
                  checked={policies.askToAcceptAgain}
                  onChange={(askToAcceptAgain) =>
                    set({ ...policies, askToAcceptAgain })
                  }
                />
              </Card>
            </div>
            <Card title={pick(policy.title)}>
              <LocalFields
                label={{ en: "Title", ar: "العنوان" }}
                value={policy.title}
                onChange={(title) => change({ title })}
                required
              />
              <LocalFields
                label={{ en: "Text", ar: "النص" }}
                rows={8}
                value={policy.body}
                onChange={(body) => change({ body })}
              />
              <RuleTokens />
            </Card>
          </div>
        );
      }}
    </ContentForm>
  );
};

const Faq = () => {
  const { t } = useI18n();
  const { tab, set } = useListState({ tab: "faq" });
  const tabs = (
    <Pills
      value={tab}
      onChange={(next) => set({ tab: next })}
      options={[
        { value: "faq", label: t("Questions", "الأسئلة الشائعة") },
        { value: "policies", label: t("Policies", "السياسات") },
      ]}
    />
  );
  return (
    <Page
      title={t("FAQ and policies", "الأسئلة والسياسات")}
      subtitle={t(
        "What guests read in Help and on the booking page",
        "النصوص التي يقرؤها الضيف في المساعدة وصفحة الحجز",
      )}
    >
      {tab === "policies" ? (
        <Policies tabs={tabs} />
      ) : (
        <Questions tabs={tabs} />
      )}
    </Page>
  );
};

export default Faq;
