import { useState } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import {
  NumberField,
  SelectField,
  TextField,
  ToggleRow,
} from "../../components/fields";
import {
  Card,
  Empty,
  Load,
  Pagination,
  Pills,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { useListState } from "../../lib/listState";
import type {
  Page as List,
  RuleChange,
  RuleException,
  Rules as Values,
} from "../../lib/types";
import {
  RULE_FIELDS,
  RULE_GROUPS,
  type RuleField as Field,
  type RuleKey as Key,
} from "../../lib/rules";
import { useUnsaved } from "../../lib/useUnsaved";

const REQUEST = {
  on_request: { en: "On request", ar: "عند الطلب" },
  not_available: { en: "Not available", ar: "غير متاح" },
};

// The value of a rule in words, for the log and the exceptions.
const useRuleText = () => {
  const { t, label, time, count, money } = useI18n();
  return (key: string, value: unknown): string => {
    const type = RULE_FIELDS.get(key as Key)?.type;
    if (value === undefined || value === null) return "–";
    switch (type) {
      case "time":
        return time(value as string);
      case "switch":
        return value ? t("On", "مفعّل") : t("Off", "متوقف");
      case "request":
        return label(REQUEST[value as keyof typeof REQUEST]);
      case "money":
        return value ? money(value as number) : t("Free", "مجانًا");
      case "list":
        return (value as number[])
          .map((item) => count(item, "hour"))
          .join(t(", ", "، "));
      case "hours":
        return count(value as number, "hour");
      case "nights":
        return count(value as number, "night");
      case "days":
        return count(value as number, "day");
      case "minutes":
        return count(value as number, "minute");
      default:
        return String(value);
    }
  };
};

type Draft = Record<Key, unknown>;

const RuleField = ({
  item,
  value,
  onChange,
}: {
  item: Field;
  value: unknown;
  onChange: (value: unknown) => void;
}) => {
  const { t, label } = useI18n();
  const units: Partial<Record<Field["type"], string>> = {
    hours: t("hours", "بالساعات"),
    nights: t("nights", "بالليالي"),
    days: t("days", "بالأيام"),
    minutes: t("minutes", "بالدقائق"),
    money: t("EGP", "بالجنيه"),
  };
  const name = label(item.name);
  const hint = item.note && label(item.note);
  if (item.type === "switch") {
    return (
      <div className="sm:col-span-2">
        <ToggleRow
          label={name}
          note={hint}
          checked={Boolean(value)}
          onChange={onChange}
        />
      </div>
    );
  }
  if (item.type === "time") {
    return (
      <TextField
        label={name}
        type="time"
        value={value as string}
        onChange={onChange}
        required
      />
    );
  }
  if (item.type === "request") {
    return (
      <SelectField
        label={name}
        value={value as string}
        onChange={onChange}
        options={Object.entries(REQUEST).map(([key, words]) => ({
          value: key,
          label: label(words),
        }))}
      />
    );
  }
  if (item.type === "list") {
    return (
      <TextField
        label={name}
        dir="ltr"
        pattern="\s*(\d{1,3}\s*(,\s*\d{1,3}\s*){0,4})?"
        value={value as string}
        onChange={onChange}
        hint={hint}
      />
    );
  }
  return (
    <NumberField
      label={t(`${name}, ${units[item.type]}`, `${name}، ${units[item.type]}`)}
      min={item.min ?? 0}
      max={item.max}
      value={value as number | null}
      onChange={onChange}
      hint={hint}
      required
    />
  );
};

const toDraft = (rules: Values): Draft => ({
  ...rules,
  arrivalReminderHours: rules.arrivalReminderHours.join(", "),
});

const General = ({ rules, tabs }: { rules: Values; tabs: React.ReactNode }) => {
  const { t, label } = useI18n();
  const [edited, setEdited] = useState<Partial<Draft>>({});
  const saved = toDraft(rules);
  const values = { ...saved, ...edited };
  const changed = Object.fromEntries(
    Object.entries(edited).filter(
      ([key, value]) => saved[key as Key] !== value,
    ),
  );
  const dirty = Object.keys(changed).length > 0;
  useUnsaved(dirty);
  const save = useSave(
    () =>
      api.put("/booking-rules", {
        ...changed,
        ...("arrivalReminderHours" in changed && {
          arrivalReminderHours: String(changed.arrivalReminderHours)
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean)
            .map(Number),
        }),
      }),
    {
      done: t(
        "Rules saved and live in the app",
        "تم حفظ القواعد وتطبيقها في التطبيق",
      ),
      // The list comes back in its own spelling: "24, 3".
      onDone: () =>
        setEdited(({ arrivalReminderHours: _list, ...rest }) => rest),
    },
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
      className="flex flex-col gap-4 lg:gap-6"
    >
      <Toolbar>
        {tabs}
        <Button
          type="submit"
          variant="primary"
          disabled={!dirty}
          busy={save.isPending}
        >
          {t("Save and apply", "حفظ وتطبيق")}
        </Button>
      </Toolbar>
      <div className="gap-5 lg:columns-2">
        {RULE_GROUPS.map((group) => (
          <Card
            key={group.title.en}
            title={label(group.title)}
            className="mb-4 break-inside-avoid lg:mb-5"
          >
            <div className="grid items-end gap-4 sm:grid-cols-2">
              {group.fields.map((item) => (
                <RuleField
                  key={item.key}
                  item={item}
                  value={values[item.key]}
                  onChange={(value) =>
                    setEdited((old) => ({ ...old, [item.key]: value }))
                  }
                />
              ))}
            </div>
          </Card>
        ))}
      </div>
    </form>
  );
};

const Exceptions = () => {
  const { t, label } = useI18n();
  const { can } = useAuth();
  const text = useRuleText();
  const query = useGet<RuleException[]>("/booking-rules/exceptions");
  return (
    <Card
      title={t("Per-apartment exceptions", "استثناءات لكل شقة")}
      note={t("Set on each apartment's own page", "تُعدّل من صفحة الشقة نفسها")}
    >
      <Load query={query}>
        {(list) =>
          list.length ? (
            <ul className="divide-y divide-line">
              {list.map((apartment) => (
                <li
                  key={apartment._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <div className="font-medium">{apartment.title}</div>
                    <div className="text-muted">
                      {Object.entries(apartment.rules)
                        .map(
                          ([key, value]) =>
                            `${label(RULE_FIELDS.get(key as Key)?.name)}: ${text(key, value)}`,
                        )
                        .join(" · ")}
                    </div>
                  </div>
                  {can("listings:edit") && (
                    <Link
                      to={`/apartments/${apartment._id}`}
                      className="font-semibold underline-offset-4 hover:underline"
                    >
                      {t("Edit", "تعديل")}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>
              {t(
                "Every apartment follows the general rules",
                "كل الشقق تتبع القواعد العامة",
              )}
            </Empty>
          )
        }
      </Load>
    </Card>
  );
};

const Log = ({
  page,
  setPage,
}: {
  page: number;
  setPage: (page: number) => void;
}) => {
  const { t, label, moment } = useI18n();
  const text = useRuleText();
  const query = useGet<List<"changes", RuleChange>>("/booking-rules/changes", {
    page,
  });
  return (
    <Card title={t("Change log", "سجل التغييرات")}>
      <Load query={query}>
        {({ changes, total, pages }) =>
          changes.length ? (
            <>
              <ul className="divide-y divide-line">
                {changes.map((entry) => (
                  <li key={entry._id} className="flex flex-col gap-1 py-3">
                    <span className="text-caption text-muted">
                      {entry.staffName} · {moment(entry.at)}
                    </span>
                    {entry.changes.map((change) => (
                      <span key={change.rule}>
                        <span className="font-medium">
                          {label(RULE_FIELDS.get(change.rule)?.name)}
                        </span>
                        :{" "}
                        {t(
                          `from ${text(change.rule, change.from)} to ${text(change.rule, change.to)}`,
                          `من ${text(change.rule, change.from)} إلى ${text(change.rule, change.to)}`,
                        )}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
              <Pagination
                {...{ page, pages, total }}
                shown={changes.length}
                size={20}
                onChange={setPage}
              />
            </>
          ) : (
            <Empty>{t("No changes yet", "لا توجد تغييرات بعد")}</Empty>
          )
        }
      </Load>
    </Card>
  );
};

const Rules = () => {
  const { t } = useI18n();
  const { tab, page, set, setPage } = useListState({ tab: "general" });
  const query = useGet<Values>("/booking-rules");
  const tabs = (
    <Pills
      value={tab}
      onChange={(next) => set({ tab: next })}
      options={[
        { value: "general", label: t("General rules", "القواعد العامة") },
        {
          value: "exceptions",
          label: t("Per-apartment exceptions", "استثناءات لكل شقة"),
        },
        { value: "log", label: t("Change log", "سجل التغييرات") },
      ]}
    />
  );
  return (
    <Page
      title={t("Times and rules", "الأوقات والقواعد")}
      subtitle={t(
        "Every time, deadline and fee in the app, in one place",
        "كل المواعيد والمهل والرسوم في التطبيق في مكان واحد",
      )}
    >
      {tab === "general" ? (
        <Load query={query}>
          {(rules) => <General rules={rules} tabs={tabs} />}
        </Load>
      ) : (
        <>
          {tabs}
          {tab === "exceptions" ? (
            <Exceptions />
          ) : (
            <Log page={page} setPage={setPage} />
          )}
        </>
      )}
    </Page>
  );
};

export default Rules;
