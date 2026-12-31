import { useState } from "react";
import { Button, IconButton } from "../../components/Button";
import { ContentForm } from "../../components/ContentForm";
import { Dialog } from "../../components/Dialog";
import {
  emptyText,
  LocalFields,
  NumberField,
  SelectField,
  Toggle,
  ToggleRow,
} from "../../components/fields";
import { ConfirmDialog } from "../../components/ReasonDialog";
import { Card, Empty, Load, MoveButtons, Pills } from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { useI18n, type Words } from "../../lib/i18n";
import { move, removeAt, replaceAt } from "../../lib/list";
import { useListState } from "../../lib/listState";
import type { LocalText } from "../../lib/types";

type Item = {
  _id: string;
  name: LocalText;
  city?: LocalText;
  visible: boolean;
  sortOrder: number;
  apartmentCount?: number;
};
type Kind = {
  path: string;
  title: Words;
  add: Words;
  // The question before deleting, with what keeps it from working.
  remove: Words;
  city?: boolean;
};

const AREAS: Kind = {
  path: "/areas",
  title: { en: "Areas", ar: "المناطق" },
  add: { en: "Add area", ar: "إضافة منطقة" },
  remove: {
    en: "An area that has apartments can't be deleted. Move them first, or hide the area.",
    ar: "المنطقة التي بها شقق لا تُحذف. انقل شققها أولًا أو أخفِ المنطقة.",
  },
  city: true,
};
const AMENITIES: Kind = {
  path: "/amenities",
  title: {
    en: "Amenities available for apartments",
    ar: "المميزات المتاحة للشقق",
  },
  add: { en: "Add amenity", ar: "إضافة ميزة" },
  remove: {
    en: "It is also removed from every apartment that has it.",
    ar: "ستُحذف أيضًا من كل الشقق التي تحتوي عليها.",
  },
};
const CAR_TYPES: Kind = {
  path: "/car-types",
  title: { en: "Car types", ar: "أنواع السيارات" },
  add: { en: "Add type", ar: "إضافة نوع" },
  remove: {
    en: "A type that has cars can't be deleted. Move them first, or hide the type.",
    ar: "النوع الذي به سيارات لا يُحذف. انقل سياراته أولًا أو أخفِ النوع.",
  },
};

const ItemDialog = ({
  kind,
  item,
  count,
  onClose,
}: {
  kind: Kind;
  item?: Item;
  count: number;
  onClose: () => void;
}) => {
  const { t, label } = useI18n();
  const [name, setName] = useState(item?.name ?? emptyText());
  const [city, setCity] = useState(item?.city ?? emptyText());
  const [deleting, setDeleting] = useState(false);
  const save = useSave(
    () => {
      const body = { name, ...(kind.city && { city }) };
      return item
        ? api.put(`${kind.path}/${item._id}`, {
            ...body,
            visible: item.visible,
            sortOrder: item.sortOrder,
          })
        : api.post(kind.path, { ...body, sortOrder: count });
    },
    { done: t("Saved", "تم الحفظ"), onDone: onClose },
  );
  const remove = useSave(() => api.delete(`${kind.path}/${item?._id}`), {
    done: t("Deleted", "تم الحذف"),
    onDone: onClose,
  });
  if (deleting) {
    return (
      <ConfirmDialog
        title={t("Delete this item?", "تأكيد الحذف")}
        text={label(kind.remove)}
        submit={t("Delete", "حذف")}
        busy={remove.isPending}
        onClose={() => setDeleting(false)}
        onSubmit={() => remove.mutate()}
      />
    );
  }
  return (
    <Dialog
      title={item ? t("Edit", "تعديل") : label(kind.add)}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save", "حفظ")}
      busy={save.isPending}
    >
      <LocalFields
        label={{ en: "Name", ar: "الاسم" }}
        value={name}
        onChange={setName}
        required
      />
      {kind.city && (
        <LocalFields
          label={{ en: "City", ar: "المدينة" }}
          value={city}
          onChange={setCity}
          required
        />
      )}
      {item && (
        <Button
          small
          variant="text"
          className="self-start text-danger"
          onClick={() => setDeleting(true)}
        >
          {t("Delete", "حذف")}
        </Button>
      )}
    </Dialog>
  );
};

const ItemList = ({ kind }: { kind: Kind }) => {
  const { t, label, pick, count } = useI18n();
  const [open, setOpen] = useState<Item | "new" | null>(null);
  const query = useGet<Item[]>(`${kind.path}/manage`);
  const save = useSave(
    (changes: Item[]) =>
      Promise.all(
        changes.map(({ _id, name, city, visible, sortOrder }) =>
          api.put(`${kind.path}/${_id}`, {
            name,
            ...(city && { city }),
            visible,
            sortOrder,
          }),
        ),
      ),
    { done: t("Saved", "تم الحفظ") },
  );
  // Only those whose place changed are saved again.
  const reorder = (items: Item[], from: number, to: number) =>
    save.mutate(
      move(items, from, to)
        .map((item, sortOrder) => ({ item, sortOrder }))
        .filter(({ item, sortOrder }) => item.sortOrder !== sortOrder)
        .map(({ item, sortOrder }) => ({ ...item, sortOrder })),
    );
  return (
    <Card
      title={label(kind.title)}
      action={
        <Button small icon="plus" onClick={() => setOpen("new")}>
          {label(kind.add)}
        </Button>
      }
    >
      <Load query={query}>
        {(items) => (
          <>
            <ul className="divide-y divide-line">
              {items.map((item, index) => (
                <li key={item._id} className="flex items-center gap-2 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{pick(item.name)}</span>
                    {item.apartmentCount !== undefined && (
                      <span className="block text-caption text-muted">
                        {[
                          pick(item.city),
                          count(item.apartmentCount, "apartment"),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                  <MoveButtons
                    index={index}
                    count={items.length}
                    onMove={(to) => reorder(items, index, to)}
                  />
                  <IconButton
                    icon="edit"
                    label={t(
                      `Edit ${pick(item.name)}`,
                      `تعديل ${pick(item.name)}`,
                    )}
                    onClick={() => setOpen(item)}
                  />
                  <Toggle
                    label={pick(item.name)}
                    checked={item.visible}
                    disabled={save.isPending}
                    onChange={(visible) => save.mutate([{ ...item, visible }])}
                  />
                </li>
              ))}
            </ul>
            {!items.length && (
              <Empty>{t("Nothing here yet", "لا يوجد شيء بعد")}</Empty>
            )}
            {open && (
              <ItemDialog
                kind={kind}
                item={open === "new" ? undefined : open}
                count={items.length}
                onClose={() => setOpen(null)}
              />
            )}
          </>
        )}
      </Load>
    </Card>
  );
};

const Filters = () => {
  const { t } = useI18n();
  return (
    <Card
      title={t("Search filters", "فلاتر البحث")}
      note={t(
        "What guests can filter apartments by",
        "ما يمكن للضيف تصفية الشقق به",
      )}
    >
      <ContentForm name="search">
        {(value, set) => (
          <>
            <ToggleRow
              label={t("Price per night", "السعر في الليلة")}
              checked={value.price.on}
              onChange={(on) =>
                set({ ...value, price: { ...value.price, on } })
              }
            />
            {value.price.on && (
              <div className="grid grid-cols-2 gap-4">
                <NumberField
                  label={t("Lowest, EGP", "الأقل بالجنيه")}
                  min={0}
                  value={value.price.min}
                  onChange={(min) =>
                    set({
                      ...value,
                      price: { ...value.price, min: min as number },
                    })
                  }
                  required
                />
                <NumberField
                  label={t("Highest, EGP", "الأعلى بالجنيه")}
                  min={(value.price.min ?? 0) + 1}
                  value={value.price.max}
                  onChange={(max) =>
                    set({
                      ...value,
                      price: { ...value.price, max: max as number },
                    })
                  }
                  required
                />
              </div>
            )}
            <ToggleRow
              label={t("Bedrooms", "عدد الغرف")}
              note={t("1 bedroom to 4 or more", "من غرفة إلى 4 غرف فأكثر")}
              checked={value.bedrooms}
              onChange={(bedrooms) => set({ ...value, bedrooms })}
            />
            <ToggleRow
              label={t("Amenities", "المميزات")}
              note={t("From the list on this page", "من القائمة في هذه الصفحة")}
              checked={value.amenities}
              onChange={(amenities) => set({ ...value, amenities })}
            />
            <ToggleRow
              label={t("Rating", "التقييم")}
              note={t("4 stars and up", "4 نجوم فأكثر")}
              checked={value.rating}
              onChange={(rating) => set({ ...value, rating })}
            />
            <SelectField
              label={t("Search result order", "ترتيب نتائج البحث")}
              value={value.defaultOrder}
              onChange={(defaultOrder) => set({ ...value, defaultOrder })}
              options={[
                { value: "recommended", label: t("Recommended", "الموصى به") },
                {
                  value: "price_asc",
                  label: t("Lowest price first", "الأقل سعرًا أولًا"),
                },
                {
                  value: "price_desc",
                  label: t("Highest price first", "الأعلى سعرًا أولًا"),
                },
                {
                  value: "rating",
                  label: t("Highest rating first", "الأعلى تقييمًا أولًا"),
                },
              ]}
            />
          </>
        )}
      </ContentForm>
    </Card>
  );
};

const HouseRules = ({ tabs }: { tabs: React.ReactNode }) => {
  const { t, number } = useI18n();
  return (
    <ContentForm name="houseRules" tabs={tabs}>
      {(rules, set) => (
        <Card
          title={t("House rules", "قواعد السكن")}
          note={t(
            "Shown on every apartment and before booking",
            "تظهر في كل شقة وقبل إتمام الحجز",
          )}
        >
          {rules.map((rule, index) => (
            <div
              key={index}
              className="flex flex-col gap-3 rounded-md border border-line p-4"
            >
              <div className="flex items-center gap-1">
                <strong className="flex-1 font-semibold">
                  {t(
                    `Rule ${number(index + 1)}`,
                    `القاعدة ${number(index + 1)}`,
                  )}
                </strong>
                <MoveButtons
                  index={index}
                  count={rules.length}
                  onMove={(to) => set(move(rules, index, to))}
                />
                <IconButton
                  icon="trash"
                  label={t("Delete rule", "حذف القاعدة")}
                  onClick={() => set(removeAt(rules, index))}
                />
                <Toggle
                  label={t("Show this rule", "إظهار القاعدة")}
                  checked={rule.visible}
                  onChange={(visible) =>
                    set(replaceAt(rules, index, { ...rule, visible }))
                  }
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <LocalFields
                  label={{ en: "Text", ar: "النص" }}
                  value={rule.text}
                  onChange={(text) =>
                    set(replaceAt(rules, index, { ...rule, text }))
                  }
                  required
                />
              </div>
            </div>
          ))}
          <Button
            icon="plus"
            className="self-start"
            onClick={() =>
              set([...rules, { visible: true, text: emptyText() }])
            }
          >
            {t("Add rule", "إضافة قاعدة")}
          </Button>
        </Card>
      )}
    </ContentForm>
  );
};

const Areas = () => {
  const { t } = useI18n();
  const { can } = useAuth();
  const lists = can("listings:edit");
  const content = can("content:edit");
  const { tab, set } = useListState({ tab: lists ? "areas" : "rules" });
  const tabs = (
    <Pills
      value={tab}
      onChange={(next) => set({ tab: next })}
      options={[
        ...(lists
          ? [
              {
                value: "areas",
                label: t("Areas and filters", "المناطق والفلاتر"),
              },
              { value: "cars", label: t("Car types", "أنواع السيارات") },
            ]
          : [{ value: "areas", label: t("Search filters", "فلاتر البحث") }]),
        ...(content
          ? [{ value: "rules", label: t("House rules", "قواعد السكن") }]
          : []),
      ]}
    />
  );
  return (
    <Page
      title={t("Areas and amenities", "المناطق والمميزات")}
      subtitle={t(
        "The lists guests choose from in the app",
        "القوائم التي يختار منها الضيف في التطبيق",
      )}
    >
      {tab === "rules" ? (
        <HouseRules tabs={tabs} />
      ) : (
        <>
          {tabs}
          {tab === "cars" ? (
            <ItemList key="cars" kind={CAR_TYPES} />
          ) : (
            <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
              {lists && (
                <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
                  <ItemList key="areas" kind={AREAS} />
                  <ItemList key="amenities" kind={AMENITIES} />
                </div>
              )}
              {content && <Filters />}
            </div>
          )}
        </>
      )}
    </Page>
  );
};

export default Areas;
