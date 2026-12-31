import { useState } from "react";
import { Button, IconButton } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { LocalFields, TextField } from "../../components/fields";
import { CardLines, Table } from "../../components/Table";
import {
  Actions,
  Card,
  Empty,
  Load,
  Ltr,
  Notice,
  Pagination,
  Pills,
  StatusBadge,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { TEXT_SECTIONS } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import type { AppText, AppTexts as Answer, LocalText } from "../../lib/types";

const STATUSES = {
  published: { en: "Published", ar: "منشور", tone: "success" },
  edited: { en: "Edited", ar: "معدّل", tone: "warning" },
  linked: { en: "Linked", ar: "مرتبط", tone: "info" },
} as const;

// The words are next to the other fields of a text, so they are picked out.
const wordsOf = ({
  key: _key,
  section: _section,
  name: _name,
  place: _place,
  original: _original,
  status: _status,
  ...words
}: AppText) => words as LocalText;

const EditText = ({
  text,
  onClose,
}: {
  text: AppText;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [words, setWords] = useState(wordsOf(text));
  const save = useSave(
    () =>
      api.patch(`/content/texts/manage/${encodeURIComponent(text.key)}`, words),
    {
      done: t(
        "Saved. Publish it to show it in the app.",
        "تم الحفظ. انشر التعديلات لتظهر في التطبيق.",
      ),
      onDone: onClose,
    },
  );
  const restore = useSave(
    () => api.post("/content/texts/restore", { keys: [text.key] }),
    {
      done: t(
        "Original text restored as a draft",
        "تمت استعادة النص الأصلي كمسودة",
      ),
      onDone: onClose,
    },
  );
  return (
    <Dialog
      title={t("Edit text", "تعديل النص")}
      subtitle={`${text.name}${text.place && ` · ${text.place}`}`}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save", "حفظ")}
      busy={save.isPending}
    >
      <LocalFields
        label={{ en: "Text", ar: "النص" }}
        rows={3}
        value={words}
        onChange={setWords}
      />
      <p className="text-caption text-muted">
        {t(
          "Keep the parts between braces, such as {name}. The app fills them in.",
          "اترك الأجزاء التي بين الأقواس مثل {name} كما هي، فالتطبيق يملؤها تلقائيًا.",
        )}
      </p>
      <Button
        small
        variant="text"
        icon="refresh"
        className="self-start"
        busy={restore.isPending}
        onClick={() => restore.mutate()}
      >
        {t("Restore the original", "استعادة النص الأصلي")}
      </Button>
    </Dialog>
  );
};

// The list of texts comes from the app's code, as a JSON file.
const ImportButton = () => {
  const { t, number } = useI18n();
  const [error, setError] = useState(false);
  const save = useSave(
    (texts: unknown) =>
      api.post<{ added: number; updated: number }>("/content/texts/import", {
        texts,
      }),
    { done: t("The app's texts are imported", "تم استيراد نصوص التطبيق") },
  );
  const read = async (file?: File) => {
    if (!file) return;
    setError(false);
    try {
      const content = JSON.parse(await file.text()) as
        unknown[] | { texts: unknown[] };
      save.mutate(Array.isArray(content) ? content : content.texts);
    } catch {
      setError(true);
    }
  };
  return (
    <label className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-md border border-line-strong px-5 text-action font-semibold hover:bg-subtle has-focus-visible:outline-2">
      {error
        ? t("This isn't a JSON file", "الملف ليس بصيغة JSON")
        : save.data
          ? t(
              `${number(save.data.added)} added`,
              `تمت إضافة ${number(save.data.added)}`,
            )
          : t("Import JSON", "استيراد JSON")}
      <input
        type="file"
        accept="application/json,.json"
        className="sr-only"
        onChange={(event) => {
          void read(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </label>
  );
};

const AppTexts = () => {
  const { t, number, count, label } = useI18n();
  const { can } = useAuth();
  const [open, setOpen] = useState<AppText | null>(null);
  const { tab, section, q, page, set, setPage } = useListState({
    tab: "all",
    section: "",
    q: "",
  });
  const query = useGet<Answer>("/content/texts/manage", {
    tab,
    section,
    q,
    page,
  });
  const waiting = query.data?.waitingToPublish ?? 0;
  const publish = useSave(() => api.post("/content/texts/publish"), {
    done: t("Published to the app", "تم النشر في التطبيق"),
  });
  const edit = (text: AppText) => (
    <IconButton
      icon="edit"
      label={t(`Edit ${text.name}`, `تعديل ${text.name}`)}
      onClick={() => setOpen(text)}
    />
  );
  return (
    <Page
      title={t("App texts", "نصوص التطبيق")}
      subtitle={t(
        "Every word the guest sees, in Arabic and English",
        "كل كلمة تظهر للضيف، بالعربية والإنجليزية",
      )}
    >
      <Toolbar>
        <Pills
          value={tab}
          onChange={(next) => set({ tab: next })}
          options={[
            { value: "all", label: t("All texts", "كل النصوص") },
            { value: "untranslated", label: t("Untranslated", "غير مترجمة") },
            {
              value: "edited",
              label: `${t("Edited", "تم تعديلها")} (${number(waiting)})`,
            },
          ]}
        />
        <Actions>
          {can("settings:manage") && <ImportButton />}
          <Button
            variant="primary"
            disabled={!waiting}
            busy={publish.isPending}
            onClick={() => publish.mutate()}
          >
            {t("Publish to app", "نشر في التطبيق")}
          </Button>
        </Actions>
      </Toolbar>
      <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-5">
        <Card className="gap-1! p-2! max-lg:hidden lg:p-2!">
          {[{ key: "", count: 0 }, ...(query.data?.sections ?? [])].map(
            (item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={section === item.key}
                onClick={() => set({ section: item.key })}
                className={`flex items-center justify-between gap-2 rounded-sm px-3 py-2 text-start ${
                  section === item.key
                    ? "bg-surface font-medium"
                    : "hover:bg-subtle"
                }`}
              >
                {item.key
                  ? label(TEXT_SECTIONS[item.key])
                  : t("All sections", "كل الأقسام")}
                {item.key && (
                  <span className="text-muted">{number(item.count)}</span>
                )}
              </button>
            ),
          )}
        </Card>
        <div className="flex min-w-0 flex-col gap-4">
          <select
            aria-label={t("Section", "القسم")}
            value={section}
            onChange={(event) => set({ section: event.target.value })}
            className="h-11 rounded-md border border-line-strong bg-white px-3 lg:hidden"
          >
            <option value="">{t("All sections", "كل الأقسام")}</option>
            {query.data?.sections.map((item) => (
              <option key={item.key} value={item.key}>
                {label(TEXT_SECTIONS[item.key])} ({item.count})
              </option>
            ))}
          </select>
          <TextField
            label={t("Search", "بحث")}
            type="search"
            value={q}
            onChange={(next) => set({ q: next })}
            placeholder={t("A word or where it shows", "كلمة أو مكان ظهورها")}
          />
          <Load query={query}>
            {({ texts, total, pages }) => (
              <>
                <Table
                  rows={texts}
                  id={(row) => row.key}
                  minWidth={680}
                  columns={[
                    {
                      title: t("Where it shows", "مكان النص"),
                      width: "1fr",
                      cell: (row) => (
                        <>
                          <span className="block font-medium">{row.name}</span>
                          <span className="block text-caption text-muted">
                            {row.place}
                          </span>
                        </>
                      ),
                    },
                    {
                      title: t("Arabic", "العربية"),
                      width: "1.3fr",
                      cell: (row) => <bdi dir="rtl">{row.ar || "–"}</bdi>,
                    },
                    {
                      title: t("English", "الإنجليزية"),
                      width: "1.3fr",
                      cell: (row) => <Ltr>{row.en || "–"}</Ltr>,
                    },
                    {
                      title: t("Status", "الحالة"),
                      width: "80px",
                      cell: (row) => (
                        <StatusBadge status={STATUSES[row.status]} />
                      ),
                    },
                    { width: "36px", cell: edit },
                  ]}
                  card={(row) => (
                    <CardLines
                      title={row.name}
                      badge={<StatusBadge status={STATUSES[row.status]} />}
                      line={
                        <>
                          <bdi dir="rtl" className="block">
                            {row.ar}
                          </bdi>
                          <bdi dir="ltr" className="block">
                            {row.en}
                          </bdi>
                        </>
                      }
                      start={row.place}
                      end={edit(row)}
                    />
                  )}
                  empty={
                    <Empty>
                      {tab === "all" && !section && !q
                        ? t(
                            "The app's texts aren't imported yet. The app's developer gives you the JSON file.",
                            "لم تُستورد نصوص التطبيق بعد. ستحصل على ملف JSON من مطوّر التطبيق.",
                          )
                        : t("No texts match", "لا توجد نصوص مطابقة")}
                    </Empty>
                  }
                />
                {total > 0 && (
                  <Pagination
                    {...{ page, pages, total }}
                    shown={texts.length}
                    size={20}
                    onChange={setPage}
                  />
                )}
              </>
            )}
          </Load>
          <Notice icon="link">
            {t(
              "“Linked” texts take their times and deadlines from Times and rules, and update with it automatically.",
              "النصوص «المرتبطة» تأخذ الأوقات والمهل من صفحة الأوقات والقواعد، وتتغير معها تلقائيًا.",
            )}
            {waiting > 0 &&
              ` ${t(
                `${count(waiting, "text")} waiting to be published.`,
                `${count(waiting, "text")} بانتظار النشر.`,
              )}`}
          </Notice>
        </div>
      </div>
      {open && <EditText text={open} onClose={() => setOpen(null)} />}
    </Page>
  );
};

export default AppTexts;
