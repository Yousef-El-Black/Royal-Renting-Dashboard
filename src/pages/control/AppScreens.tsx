import { useState } from "react";
import { useNavigate } from "react-router";
import { ContentForm } from "../../components/ContentForm";
import {
  LocalFields,
  SelectField,
  TextField,
  Toggle,
} from "../../components/fields";
import { Icon } from "../../components/Icon";
import { ImageField } from "../../components/ImageField";
import { Phone } from "../../components/Phone";
import { Card, MoveButtons, Pills } from "../../components/ui";
import { Page } from "../../layout/Page";
import { imageUrl } from "../../lib/api";
import { cairoLocal, cairoMoment } from "../../lib/format";
import { useI18n, type Words } from "../../lib/i18n";
import { move, replaceAt } from "../../lib/list";
import { useListState } from "../../lib/listState";
import type { EmptyScreen, HomeSection } from "../../lib/types";

const SECTIONS: Record<HomeSection["key"], { name: Words; note: Words }> = {
  upcoming_stay: {
    name: { en: "Upcoming stay", ar: "الإقامة القادمة" },
    note: {
      en: "Only for guests with an upcoming booking",
      ar: "تظهر لمن لديه حجز قادم فقط",
    },
  },
  quick_search: {
    name: { en: "Quick search", ar: "البحث السريع" },
    note: { en: "Area, dates and guests", ar: "المنطقة والتواريخ والضيوف" },
  },
  areas_bar: {
    name: { en: "Areas bar", ar: "شريط المناطق" },
    note: {
      en: "The areas shown on “Areas and amenities”",
      ar: "المناطق الظاهرة في «المناطق والمميزات»",
    },
  },
  cars_banner: {
    name: { en: "Luxury cars banner", ar: "بانر السيارات الفاخرة" },
    note: { en: "Opens the cars section", ar: "يفتح قسم السيارات" },
  },
  top_picks: {
    name: { en: "Top picks", ar: "الأكثر تميزًا" },
    note: { en: "Chosen on the Apartments page", ar: "تُختار من صفحة الشقق" },
  },
  near_you: {
    name: { en: "Near you", ar: "بالقرب منك" },
    note: { en: "Based on the guest's location", ar: "حسب موقع الضيف" },
  },
};
// These have a title of their own in the app.
const WITH_WORDS: HomeSection["key"][] = [
  "cars_banner",
  "top_picks",
  "near_you",
];

const HomePreview = ({ sections }: { sections: HomeSection[] }) => {
  const { t, pick, label } = useI18n();
  const cards = (
    <div className="grid grid-cols-2 gap-2">
      <span className="h-16 rounded-sm bg-surface" />
      <span className="h-16 rounded-sm bg-surface" />
    </div>
  );
  return (
    <Phone>
      <div>
        <div className="font-semibold">
          {t("Good evening, Ahmed", "مساء الخير، أحمد")}
        </div>
        <div className="text-muted">
          {t("Find your next stay", "اعثر على إقامتك القادمة")}
        </div>
      </div>
      {sections
        .filter(({ visible }) => visible)
        .map((section) => {
          const title =
            pick(section.title) || label(SECTIONS[section.key].name);
          switch (section.key) {
            case "cars_banner":
              return (
                <div
                  key={section.key}
                  className="rounded-md bg-ink p-3 text-white"
                >
                  <div className="font-semibold">{title}</div>
                  <div className="opacity-80">{pick(section.description)}</div>
                </div>
              );
            case "quick_search":
              return (
                <div
                  key={section.key}
                  className="flex flex-col gap-2 rounded-md border border-line p-3"
                >
                  <span>
                    {t("Area, dates and guests", "المنطقة والتواريخ والضيوف")}
                  </span>
                  <span className="rounded-sm bg-ink py-1.5 text-center font-medium text-white">
                    {t("Search", "بحث")}
                  </span>
                </div>
              );
            case "areas_bar":
              return (
                <div key={section.key} className="flex gap-1.5">
                  <span className="rounded-full bg-ink px-2.5 py-1 text-white">
                    {t("All areas", "كل المناطق")}
                  </span>
                  <span className="w-16 rounded-full bg-surface" />
                  <span className="w-12 rounded-full bg-surface" />
                </div>
              );
            case "upcoming_stay":
              return (
                <div key={section.key} className="rounded-md bg-surface p-3">
                  {title}
                </div>
              );
            default:
              return (
                <div key={section.key} className="flex flex-col gap-2">
                  <div className="flex justify-between">
                    <strong className="font-semibold">{title}</strong>
                    <span className="text-muted">
                      {t("See all", "عرض الكل")}
                    </span>
                  </div>
                  {cards}
                </div>
              );
          }
        })}
    </Phone>
  );
};

const SectionEditor = ({
  section,
  onChange,
}: {
  section: HomeSection;
  onChange: (section: HomeSection) => void;
}) => {
  const { t, label } = useI18n();
  const set = (next: Partial<HomeSection>) => onChange({ ...section, ...next });
  const day = (at: string | null) => (at ? cairoLocal(at) : "");
  const moment = (value: string) => (value ? cairoMoment(value) : null);
  return (
    <Card
      title={t(
        `Edit ${label(SECTIONS[section.key].name)}`,
        `تعديل ${label(SECTIONS[section.key].name)}`,
      )}
    >
      {WITH_WORDS.includes(section.key) && (
        <div className="grid gap-4 sm:grid-cols-2">
          <LocalFields
            label={{ en: "Title", ar: "العنوان" }}
            value={section.title}
            onChange={(title) => set({ title })}
          />
          {section.key === "cars_banner" && (
            <LocalFields
              label={{ en: "Description", ar: "الوصف" }}
              value={section.description}
              onChange={(description) => set({ description })}
            />
          )}
        </div>
      )}
      {section.key === "cars_banner" && (
        <SelectField
          label={t("When tapped, open", "عند الضغط يفتح")}
          value={section.opens}
          onChange={(opens) => set({ opens })}
          options={[
            { value: "cars", label: t("Cars", "السيارات") },
            { value: "search", label: t("Apartment search", "البحث عن شقة") },
            {
              value: "favorites",
              label: t("Saved apartments", "الشقق المحفوظة"),
            },
            { value: "none", label: t("Nothing", "لا شيء") },
          ]}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t("Show from (optional)", "يظهر من (اختياري)")}
          type="datetime-local"
          value={day(section.showFrom)}
          onChange={(value) => set({ showFrom: moment(value) })}
        />
        <TextField
          label={t("Show until (optional)", "يظهر حتى (اختياري)")}
          type="datetime-local"
          min={day(section.showFrom)}
          value={day(section.showUntil)}
          onChange={(value) => set({ showUntil: moment(value) })}
        />
      </div>
    </Card>
  );
};

const HomeTab = ({ tabs }: { tabs: React.ReactNode }) => {
  const { t, label } = useI18n();
  const [open, setOpen] = useState<HomeSection["key"]>("cars_banner");
  return (
    <ContentForm name="home" tabs={tabs}>
      {(sections, set) => {
        const index = sections.findIndex(({ key }) => key === open);
        return (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
            <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
              <Card
                title={t("Screen sections", "أقسام الشاشة")}
                note={t(
                  "Use the arrows to reorder. Press a section to edit it.",
                  "استخدم الأسهم لتغيير الترتيب، واضغط على القسم لتعديله.",
                )}
              >
                <ul className="divide-y divide-line">
                  {sections.map((section, at) => (
                    <li
                      key={section.key}
                      className="flex items-center gap-2 py-2.5"
                    >
                      <button
                        type="button"
                        aria-pressed={open === section.key}
                        onClick={() => setOpen(section.key)}
                        className={`min-w-0 flex-1 rounded-sm px-2 py-1 text-start ${open === section.key ? "bg-surface" : ""}`}
                      >
                        <span className="block font-medium">
                          {label(SECTIONS[section.key].name)}
                        </span>
                        <span className="block text-caption text-muted">
                          {label(SECTIONS[section.key].note)}
                        </span>
                      </button>
                      <MoveButtons
                        index={at}
                        count={sections.length}
                        onMove={(to) => set(move(sections, at, to))}
                      />
                      <Toggle
                        label={label(SECTIONS[section.key].name)}
                        checked={section.visible}
                        onChange={(visible) =>
                          set(replaceAt(sections, at, { ...section, visible }))
                        }
                      />
                    </li>
                  ))}
                </ul>
              </Card>
              <SectionEditor
                section={sections[index]}
                onChange={(section) => set(replaceAt(sections, index, section))}
              />
            </div>
            <HomePreview sections={sections} />
          </div>
        );
      }}
    </ContentForm>
  );
};

const WelcomeTab = ({ tabs }: { tabs: React.ReactNode }) => {
  const { t, number, pick } = useI18n();
  return (
    <ContentForm name="welcome" tabs={tabs}>
      {(screens, set) => (
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
          {screens.map((screen, index) => {
            const change = (next: Partial<typeof screen>) =>
              set(replaceAt(screens, index, { ...screen, ...next }));
            return (
              <Card
                key={index}
                title={t(
                  `Screen ${number(index + 1)}`,
                  `الشاشة ${number(index + 1)}`,
                )}
                action={
                  <Toggle
                    label={t("Show this screen", "إظهار الشاشة")}
                    checked={screen.visible}
                    onChange={(visible) => change({ visible })}
                  />
                }
              >
                <Phone className="min-h-[380px]! bg-white">
                  <span className="self-end text-muted">
                    {t("Skip", "تخطي")}
                  </span>
                  {screen.imageId ? (
                    <img
                      src={imageUrl(screen.imageId)}
                      alt=""
                      className="h-40 w-full rounded-md object-cover"
                    />
                  ) : (
                    <span className="flex h-40 items-center justify-center rounded-md bg-surface text-icon">
                      <Icon name="image" size={28} />
                    </span>
                  )}
                  <strong className="text-action">{pick(screen.title)}</strong>
                  <span className="text-muted">{pick(screen.description)}</span>
                </Phone>
                <LocalFields
                  label={{ en: "Title", ar: "العنوان" }}
                  value={screen.title}
                  onChange={(title) => change({ title })}
                  required
                />
                <LocalFields
                  label={{ en: "Description", ar: "الوصف" }}
                  rows={3}
                  value={screen.description}
                  onChange={(description) => change({ description })}
                />
                <ImageField
                  label={t("Photo", "الصورة")}
                  imageId={screen.imageId}
                  onChange={(imageId) => change({ imageId })}
                />
              </Card>
            );
          })}
        </div>
      )}
    </ContentForm>
  );
};

const EMPTY: Record<EmptyScreen["key"], Words> = {
  no_results: { en: "No search results", ar: "لا توجد نتائج بحث" },
  no_bookings: { en: "No bookings yet", ar: "لا توجد حجوزات" },
  no_favorites: { en: "No saved apartments", ar: "لا توجد شقق محفوظة" },
  no_internet: { en: "No internet", ar: "لا يوجد إنترنت" },
};

const EmptyTab = ({ tabs }: { tabs: React.ReactNode }) => {
  const { label } = useI18n();
  return (
    <ContentForm name="emptyScreens" tabs={tabs}>
      {(screens, set) => (
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
          {screens.map((screen, index) => {
            const change = (next: Partial<typeof screen>) =>
              set(replaceAt(screens, index, { ...screen, ...next }));
            return (
              <Card key={screen.key} title={label(EMPTY[screen.key])}>
                <LocalFields
                  label={{ en: "Title", ar: "العنوان" }}
                  value={screen.title}
                  onChange={(title) => change({ title })}
                  required
                />
                <LocalFields
                  label={{ en: "Description", ar: "الوصف" }}
                  rows={2}
                  value={screen.description}
                  onChange={(description) => change({ description })}
                />
              </Card>
            );
          })}
        </div>
      )}
    </ContentForm>
  );
};

const AppScreens = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { tab, set } = useListState({ tab: "home" });
  const tabs = (
    <Pills
      value={tab}
      onChange={(next) =>
        next === "areas" ? void navigate("/areas") : set({ tab: next })
      }
      options={[
        { value: "home", label: t("Home screen", "الشاشة الرئيسية") },
        { value: "welcome", label: t("Welcome screens", "شاشات الترحيب") },
        { value: "areas", label: t("Areas and filters", "المناطق والفلاتر") },
        { value: "empty", label: t("Empty screens", "الشاشات الفارغة") },
      ]}
    />
  );
  return (
    <Page
      title={t("App screens", "شاشات التطبيق")}
      subtitle={t(
        "Change app content and order without releasing an update",
        "تحكم في محتوى التطبيق وترتيبه من دون إصدار تحديث جديد",
      )}
    >
      {tab === "welcome" ? (
        <WelcomeTab tabs={tabs} />
      ) : tab === "empty" ? (
        <EmptyTab tabs={tabs} />
      ) : (
        <HomeTab tabs={tabs} />
      )}
    </Page>
  );
};

export default AppScreens;
