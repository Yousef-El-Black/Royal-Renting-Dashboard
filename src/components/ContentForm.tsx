import { useState, type FormEvent, type ReactNode } from "react";
import { api } from "../lib/api";
import { useGet, useSave } from "../lib/data";
import { useI18n } from "../lib/i18n";
import type { Content, ContentByKey, ContentKey } from "../lib/types";
import { useUnsaved } from "../lib/useUnsaved";
import { Button } from "./Button";
import { useToast } from "./Toast";
import { Actions, Load, Notice, Toolbar } from "./ui";

type Value<K extends ContentKey> = ContentByKey[K];

// One of the app's pages: what is written stays a draft until it is published.
// "Settings" and "messaging" have no drafts, so they save straight away.
export const ContentForm = <K extends ContentKey>({
  name,
  tabs,
  live = false,
  save: saveLabel,
  extra,
  children,
}: {
  name: K;
  tabs?: ReactNode;
  live?: boolean;
  save?: string;
  extra?: (set: (value: Value<K>) => void) => ReactNode;
  children: (
    value: Value<K>,
    set: (value: Value<K>) => void,
    data: Content<K>,
  ) => ReactNode;
}) => {
  const { t, moment } = useI18n();
  const toast = useToast();
  const path = `/content/manage/${name}`;
  const query = useGet<Content<K>>(path);
  const [edited, setEdited] = useState<Value<K> | null>(null);
  const saved = query.data?.content;
  const value = edited ?? saved;
  const dirty =
    edited !== null && JSON.stringify(edited) !== JSON.stringify(saved);
  useUnsaved(dirty);

  const save = useSave(
    async (publish: boolean) => {
      let answer: Content<K> | undefined;
      if (dirty) answer = await api.put<Content<K>>(path, edited);
      if (publish) answer = await api.post<Content<K>>(`${path}/publish`);
      return { answer, publish };
    },
    {
      onDone: ({ answer, publish }) => {
        if (answer) setEdited(answer.content);
        toast(
          publish
            ? t("Published to the app", "تم النشر في التطبيق")
            : live
              ? t("Saved and live", "تم الحفظ والتطبيق")
              : t("Draft saved", "تم حفظ المسودة"),
        );
      },
    },
  );
  const discard = useSave(() => api.delete<Content<K>>(`${path}/draft`), {
    done: t("Draft deleted", "تم حذف المسودة"),
    onDone: ({ content }) => setEdited(content),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter;
    save.mutate(button?.getAttribute("value") === "publish");
  };
  const { data } = query;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 lg:gap-6">
      <Toolbar>
        {tabs ?? <span />}
        <Actions>
          {extra?.(setEdited)}
          {live ? (
            <Button
              type="submit"
              variant="primary"
              busy={save.isPending}
              disabled={!dirty}
            >
              {saveLabel}
            </Button>
          ) : (
            <>
              <Button
                type="submit"
                value="draft"
                busy={save.isPending}
                disabled={!dirty}
              >
                {t("Save draft", "حفظ كمسودة")}
              </Button>
              <Button
                type="submit"
                value="publish"
                variant="primary"
                busy={save.isPending}
                disabled={!dirty && !data?.hasDraft}
              >
                {t("Publish to app", "نشر في التطبيق")}
              </Button>
            </>
          )}
        </Actions>
      </Toolbar>
      {data?.hasDraft && (
        <Notice
          tone="warning"
          icon="edit"
          title={t("A draft is waiting to be published", "توجد مسودة لم تُنشر")}
          action={
            <Button
              small
              busy={discard.isPending}
              onClick={() => discard.mutate()}
            >
              {t("Delete draft", "حذف المسودة")}
            </Button>
          }
        >
          {data.draftBy}
          {data.draftAt && ` · ${moment(data.draftAt)}`}
        </Notice>
      )}
      <Load query={query}>
        {(answer) => value && children(value, setEdited, answer)}
      </Load>
      {data?.publishedAt && (
        <p className="text-caption text-muted">
          {live ? t("Last saved", "آخر حفظ") : t("Last published", "آخر نشر")}:{" "}
          {moment(data.publishedAt)}
          {data.publishedBy && ` · ${data.publishedBy}`}
        </p>
      )}
    </form>
  );
};
