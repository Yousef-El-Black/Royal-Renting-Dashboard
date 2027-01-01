import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button, IconButton } from "../../components/Button";
import { ConfirmDialog } from "../../components/ReasonDialog";
import {
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
  ToggleRow,
  useLanguages,
} from "../../components/fields";
import { PhotoGrid } from "../../components/PhotoGrid";
import {
  Actions,
  Card,
  Divider,
  Load,
  Loading,
  Notice,
  Pills,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { ROOMS } from "../../lib/labels";
import { removeAt, replaceAt } from "../../lib/list";
import { useOptions } from "../../lib/options";
import type {
  Amenity,
  Apartment,
  ApartmentDetail,
  Area,
  Photo,
  Room,
  Season,
} from "../../lib/types";
import { useToast } from "../../components/Toast";
import { useApartmentTitle } from "./Apartments";

type Numbers = Record<
  | "longitude"
  | "latitude"
  | "area"
  | "guestCapacity"
  | "baths"
  | "bedrooms"
  | "price"
  | "minStay",
  number | null
>;
type SeasonForm = Omit<Season, "price"> & { price: number | null };
type Form = Omit<
  Apartment,
  | "_id"
  | "ratingAverage"
  | "ratingCount"
  | "updatedAt"
  | "checkInGuide"
  | "seasonalPrices"
  | keyof Numbers
> &
  Numbers & {
    seasonalPrices: SeasonForm[];
    checkInGuide: NonNullable<Apartment["checkInGuide"]>;
  };

const NEW: Form = {
  longitude: null,
  latitude: null,
  area: null,
  guestCapacity: 2,
  baths: 1,
  bedrooms: 1,
  price: null,
  weekendPrice: null,
  weekendNights: [5, 6],
  minStay: 1,
  seasonalPrices: [],
  photos: [],
  amenityIds: [],
  details: [],
  checkInGuide: { enabled: true, wifiName: "", wifiPassword: "" },
  visible: false,
  featured: false,
  guestFavourite: false,
  bookingsPaused: false,
};

const toForm = (apartment: Apartment): Form => ({
  longitude: apartment.longitude,
  latitude: apartment.latitude,
  area: apartment.area,
  areaId: apartment.areaId,
  guestCapacity: apartment.guestCapacity,
  baths: apartment.baths,
  bedrooms: apartment.bedrooms,
  price: apartment.price,
  weekendPrice: apartment.weekendPrice ?? null,
  weekendNights: apartment.weekendNights,
  minStay: apartment.minStay,
  seasonalPrices: apartment.seasonalPrices.map(
    ({ name, from, to, price, weekendPrice }) => ({
      name,
      from,
      to,
      price,
      weekendPrice: weekendPrice ?? null,
    }),
  ),
  photos: apartment.photos,
  amenityIds: apartment.amenityIds,
  details: apartment.details,
  checkInGuide: {
    enabled: apartment.checkInGuide?.enabled ?? true,
    wifiName: apartment.checkInGuide?.wifiName ?? "",
    wifiPassword: apartment.checkInGuide?.wifiPassword ?? "",
    checkInTime: apartment.checkInGuide?.checkInTime ?? null,
    checkOutTime: apartment.checkInGuide?.checkOutTime ?? null,
    sendHoursBefore: apartment.checkInGuide?.sendHoursBefore ?? null,
  },
  visible: apartment.visible,
  featured: apartment.featured,
  guestFavourite: apartment.guestFavourite,
  bookingsPaused: apartment.bookingsPaused,
});

const toBody = ({ areaId, photos, details, ...form }: Form) => ({
  ...form,
  ...(areaId && { areaId }),
  photos: photos.map(({ imageId, room, caption }) => ({
    imageId,
    room,
    ...(caption && { caption }),
  })),
  // The address is required in every language that has any text.
  details: details
    .filter(({ title, about, address }) => title || about || address)
    .map(({ lang, title, about, address, rules }) => ({
      lang,
      title: title ?? "",
      about: about ?? "",
      address,
      rules,
    })),
});

type Part = {
  form: Form;
  set: (change: Partial<Form>) => void;
};

const Details = ({ form, set }: Part) => {
  const { t, pick } = useI18n();
  const languages = useLanguages();
  const { data: areas } = useGet<Area[]>("/areas/manage");
  const detail = (lang: string): ApartmentDetail =>
    form.details.find((item) => item.lang === lang) ?? {
      lang,
      title: "",
      about: "",
      address: "",
      rules: [],
    };
  const change = (lang: string, next: Partial<ApartmentDetail>) =>
    set({
      details: [
        ...form.details.filter((item) => item.lang !== lang),
        { ...detail(lang), ...next },
      ],
    });
  const field = (
    en: string,
    ar: string,
    key: "title" | "about" | "address",
    rows?: number,
  ) =>
    languages.map(({ code, name, direction }) => {
      const required = key !== "about" && (code === "ar" || code === "en");
      const props = {
        label: t(`${en} in ${name}`, `${ar} ب${name}`),
        value: detail(code)[key] ?? "",
        onChange: (value: string) => change(code, { [key]: value }),
        dir: direction,
        required,
      };
      return rows ? (
        <TextAreaField key={key + code} rows={rows} {...props} />
      ) : (
        <TextField key={key + code} {...props} />
      );
    });
  return (
    <Card title={t("Basic details", "البيانات الأساسية")}>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("Name", "الاسم", "title")}
        {field("Description", "الوصف", "about", 4)}
        {field("Address", "العنوان", "address")}
        <SelectField
          label={t("Area", "المنطقة")}
          value={form.areaId ?? ""}
          onChange={(areaId) => set({ areaId })}
          placeholder={t("Choose area", "اختر المنطقة")}
          options={(areas ?? []).map((area) => ({
            value: area._id,
            label: pick(area.name),
          }))}
        />
        <NumberField
          label={t("Size, m²", "المساحة، م²")}
          min={1}
          step="any"
          value={form.area}
          onChange={(area) => set({ area })}
          required
        />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <NumberField
          label={t("Bedrooms", "غرف النوم")}
          min={0}
          max={50}
          value={form.bedrooms}
          onChange={(bedrooms) => set({ bedrooms })}
          required
        />
        <NumberField
          label={t("Bathrooms", "الحمامات")}
          min={0}
          max={50}
          value={form.baths}
          onChange={(baths) => set({ baths })}
          required
        />
        <NumberField
          label={t("Guests", "عدد الضيوف")}
          min={1}
          max={50}
          value={form.guestCapacity}
          onChange={(guestCapacity) => set({ guestCapacity })}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <NumberField
          label={t("Latitude", "خط العرض")}
          min={-90}
          max={90}
          step="any"
          value={form.latitude}
          onChange={(latitude) => set({ latitude })}
          hint={t("From Google Maps", "من خرائط جوجل")}
          required
        />
        <NumberField
          label={t("Longitude", "خط الطول")}
          min={-180}
          max={180}
          step="any"
          value={form.longitude}
          onChange={(longitude) => set({ longitude })}
          required
        />
      </div>
      <Divider />
      <h3 className="font-semibold">
        {t("Rules of this apartment", "قواعد هذه الشقة")}
      </h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {languages.map(({ code, name, direction }) => (
          <TextAreaField
            key={code}
            label={t(`Rules in ${name}`, `القواعد ب${name}`)}
            rows={3}
            dir={direction}
            value={detail(code).rules.join("\n")}
            onChange={(text) => change(code, { rules: text.split("\n") })}
            hint={t("One rule on each line", "قاعدة في كل سطر")}
          />
        ))}
      </div>
    </Card>
  );
};

const Photos = ({ form, set }: Part) => {
  const { t } = useI18n();
  const rooms = useOptions<Room>(ROOMS);
  return (
    <Card title={t("Photos", "الصور")}>
      <PhotoGrid<Photo>
        photos={form.photos}
        onChange={(photos) => set({ photos })}
        create={(image) => ({ ...image, room: "other" })}
      >
        {(photo, index) => (
          <select
            aria-label={t("Room", "الغرفة")}
            value={photo.room}
            onChange={(event) =>
              set({
                photos: replaceAt(form.photos, index, {
                  ...photo,
                  room: event.target.value as Room,
                }),
              })
            }
            className="h-9 w-full rounded-sm border border-line-strong bg-white px-2 text-caption"
          >
            {rooms.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
      </PhotoGrid>
    </Card>
  );
};

const Amenities = ({ form, set }: Part) => {
  const { t, pick, count } = useI18n();
  const { data } = useGet<Amenity[]>("/amenities/manage");
  return (
    <Card
      title={t("Amenities", "المميزات")}
      action={
        <span className="text-muted">
          {count(form.amenityIds.length, "amenity")}
        </span>
      }
    >
      <div className="flex flex-wrap gap-2">
        {data?.map((amenity) => {
          const on = form.amenityIds.includes(amenity._id);
          return (
            <button
              key={amenity._id}
              type="button"
              aria-pressed={on}
              onClick={() =>
                set({
                  amenityIds: on
                    ? form.amenityIds.filter((id) => id !== amenity._id)
                    : [...form.amenityIds, amenity._id],
                })
              }
              className={`rounded-full border px-3.5 py-1.5 ${
                on
                  ? "border-ink bg-ink text-white"
                  : "border-line-strong hover:bg-subtle"
              }`}
            >
              {pick(amenity.name)}
            </button>
          );
        })}
        {data?.length === 0 && (
          <p className="text-muted">
            {t(
              "Add amenities from “Areas and amenities” first.",
              "أضف المميزات من صفحة «المناطق والمميزات» أولًا.",
            )}
          </p>
        )}
      </div>
    </Card>
  );
};

const Guide = ({ form, set }: Part) => {
  const { t } = useI18n();
  const guide = form.checkInGuide;
  const change = (next: Partial<typeof guide>) =>
    set({ checkInGuide: { ...guide, ...next } });
  const usual = t("Empty = the general rule", "فارغ = القاعدة العامة");
  return (
    <Card title={t("Check-in guide in the app", "دليل الوصول داخل التطبيق")}>
      <ToggleRow
        label={t("Show the guide to guests", "إظهار الدليل للضيوف")}
        note={t(
          "Address, door code and Wi-Fi, before arrival",
          "العنوان ورمز الباب والواي فاي قبل الوصول",
        )}
        checked={guide.enabled}
        onChange={(enabled) => change({ enabled })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t("Wi-Fi network", "شبكة الواي فاي")}
          dir="ltr"
          value={guide.wifiName}
          onChange={(wifiName) => change({ wifiName })}
          maxLength={100}
        />
        <TextField
          label={t("Wi-Fi password", "كلمة مرور الواي فاي")}
          dir="ltr"
          autoComplete="off"
          value={guide.wifiPassword}
          onChange={(wifiPassword) => change({ wifiPassword })}
          maxLength={100}
        />
        <TextField
          label={t("Check-in time", "وقت الوصول")}
          type="time"
          value={guide.checkInTime ?? ""}
          onChange={(value) => change({ checkInTime: value || null })}
          hint={usual}
        />
        <TextField
          label={t("Check-out time", "وقت المغادرة")}
          type="time"
          value={guide.checkOutTime ?? ""}
          onChange={(value) => change({ checkOutTime: value || null })}
          hint={usual}
        />
        <NumberField
          label={t(
            "Send the guide, hours before arrival",
            "إرسال الدليل قبل الوصول بالساعات",
          )}
          min={0}
          max={168}
          value={guide.sendHoursBefore}
          onChange={(sendHoursBefore) => change({ sendHoursBefore })}
          hint={usual}
        />
      </div>
    </Card>
  );
};

const Pricing = ({ form, set }: Part) => {
  const { t, dayName } = useI18n();
  const seasons = form.seasonalPrices;
  const change = (index: number, next: Partial<SeasonForm>) =>
    set({
      seasonalPrices: replaceAt(seasons, index, { ...seasons[index], ...next }),
    });
  return (
    <Card title={t("Pricing", "التسعير")}>
      <div className="grid grid-cols-2 gap-4">
        <NumberField
          label={t("Night, EGP", "الليلة بالجنيه")}
          min={1}
          value={form.price}
          onChange={(price) => set({ price })}
          required
        />
        <NumberField
          label={t("Weekend, EGP", "نهاية الأسبوع بالجنيه")}
          min={1}
          value={form.weekendPrice}
          onChange={(weekendPrice) => set({ weekendPrice })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className="font-medium">
          {t("Weekend nights", "ليالي نهاية الأسبوع")}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {[6, 0, 1, 2, 3, 4, 5].map((weekday) => {
            const on = form.weekendNights.includes(weekday);
            return (
              <button
                key={weekday}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  set({
                    weekendNights: on
                      ? form.weekendNights.filter((night) => night !== weekday)
                      : [...form.weekendNights, weekday],
                  })
                }
                className={`rounded-sm border px-2.5 py-1 text-caption ${
                  on ? "border-ink bg-ink text-white" : "border-line-strong"
                }`}
              >
                {/* 2 January 2000 was a Sunday. */}
                {dayName(`2000-01-0${weekday + 2}`)}
              </button>
            );
          })}
        </div>
      </div>
      <NumberField
        label={t("Shortest stay, nights", "أقل مدة إقامة بالليالي")}
        min={1}
        max={90}
        value={form.minStay}
        onChange={(minStay) => set({ minStay })}
        required
      />
      <Divider />
      <h3 className="font-semibold">{t("Seasonal prices", "أسعار المواسم")}</h3>
      {seasons.map((season, index) => (
        <div
          key={index}
          className="flex flex-col gap-3 rounded-md border border-line p-3"
        >
          <div className="flex items-end gap-2">
            <TextField
              label={t("Season", "الموسم")}
              placeholder={t("New Year", "رأس السنة")}
              value={season.name}
              onChange={(name) => change(index, { name })}
              className="flex-1"
              required
            />
            <IconButton
              icon="trash"
              label={t("Remove season", "حذف الموسم")}
              className="mb-1"
              onClick={() => set({ seasonalPrices: removeAt(seasons, index) })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label={t("First night", "أول ليلة")}
              type="date"
              value={season.from}
              onChange={(from) => change(index, { from })}
              required
            />
            <TextField
              label={t("Last night", "آخر ليلة")}
              type="date"
              min={season.from}
              value={season.to}
              onChange={(to) => change(index, { to })}
              required
            />
            <NumberField
              label={t("Night, EGP", "الليلة بالجنيه")}
              min={1}
              value={season.price}
              onChange={(price) => change(index, { price })}
              required
            />
            <NumberField
              label={t("Weekend, EGP", "نهاية الأسبوع")}
              min={1}
              value={season.weekendPrice}
              onChange={(weekendPrice) => change(index, { weekendPrice })}
            />
          </div>
        </div>
      ))}
      <Button
        small
        icon="plus"
        onClick={() =>
          set({
            seasonalPrices: [
              ...seasons,
              { name: "", from: "", to: "", price: null, weekendPrice: null },
            ],
          })
        }
      >
        {t("Add season", "إضافة موسم")}
      </Button>
    </Card>
  );
};

const Visibility = ({ form, set }: Part) => {
  const { t } = useI18n();
  return (
    <Card title={t("Visibility in the app", "الظهور في التطبيق")}>
      <ToggleRow
        label={t("Visible to guests", "ظاهرة للضيوف")}
        checked={form.visible}
        onChange={(visible) => set({ visible })}
      />
      <ToggleRow
        label={t("In “Top picks”", "ضمن «الأكثر تميزًا»")}
        checked={form.featured}
        onChange={(featured) => set({ featured })}
      />
      <ToggleRow
        label={t("“Guest favourite” badge", "شارة «مفضّلة عند الضيوف»")}
        checked={form.guestFavourite}
        onChange={(guestFavourite) => set({ guestFavourite })}
      />
      <ToggleRow
        label={t("Pause bookings", "إيقاف الحجز مؤقتًا")}
        note={t(
          "The apartment stays in the app without a booking button",
          "تظل الشقة ظاهرة من دون إمكانية حجزها",
        )}
        checked={form.bookingsPaused}
        onChange={(bookingsPaused) => set({ bookingsPaused })}
      />
    </Card>
  );
};

const Editor = ({ apartment }: { apartment?: Apartment }) => {
  const { t, moment } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const draft = apartment?.draft;
  const [form, setForm] = useState<Form>(() =>
    apartment ? toForm(draft?.apartment ?? apartment) : NEW,
  );
  const [deleting, setDeleting] = useState(false);
  const set = (change: Partial<Form>) =>
    setForm((old) => ({ ...old, ...change }));
  const [section, setSection] = useState("details");
  const save = useSave(
    async (publish: boolean) => {
      const body = toBody({
        ...form,
        details: form.details.map((detail) => ({
          ...detail,
          rules: detail.rules.map((rule) => rule.trim()).filter(Boolean),
        })),
      });
      if (apartment) {
        const path = `/apartments/${apartment._id}`;
        if (publish && !draft) {
          await api.put(path, body);
        } else {
          // The server keeps no draft when nothing differs from the app.
          const saved = await api.put<Pick<Apartment, "draft">>(
            `${path}/draft`,
            body,
          );
          if (publish && saved.draft) await api.post(`${path}/draft/publish`);
        }
        return { id: apartment._id, publish };
      }
      const created = await api.post<{ apartment: Apartment }>(
        "/apartments",
        body,
      );
      return { id: created.apartment._id, publish };
    },
    {
      onDone: ({ id, publish }) => {
        toast(
          publish
            ? t("Published to the app", "تم النشر في التطبيق")
            : t("Draft saved", "تم حفظ المسودة"),
        );
        if (!apartment) {
          void navigate(`/apartments/${id}`, { replace: true });
        }
      },
    },
  );
  const discard = useSave(
    () => api.delete(`/apartments/${apartment?._id}/draft`),
    {
      done: t("Draft deleted", "تم حذف المسودة"),
      onDone: () => apartment && setForm(toForm(apartment)),
    },
  );
  const remove = useSave(() => api.delete(`/apartments/${apartment?._id}`), {
    done: t("Apartment deleted", "تم حذف الشقة"),
    onDone: () => void navigate("/apartments", { replace: true }),
  });
  const part = { form, set };
  // Phones show one part at a time. A hidden required field can't be focused
  // by the browser, so the parts are only hidden with CSS on phones and the
  // check opens the one with the problem.
  const shown = (name: string) =>
    `flex min-w-0 flex-col gap-4 lg:flex lg:gap-5 ${section === name ? "" : "max-lg:hidden"}`;
  return (
    <form
      onInvalidCapture={(event) => {
        const name = (event.target as Element)
          .closest("[data-part]")
          ?.getAttribute("data-part");
        if (name) setSection(name);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const button = (event.nativeEvent as SubmitEvent).submitter;
        save.mutate(button?.getAttribute("value") !== "draft");
      }}
      className="flex flex-col gap-4 lg:gap-6"
    >
      {draft && (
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
          {draft.savedBy} · {moment(draft.savedAt)}
        </Notice>
      )}
      <div className="lg:hidden">
        <Pills
          value={section}
          onChange={setSection}
          options={[
            { value: "details", label: t("Details", "البيانات") },
            { value: "photos", label: t("Photos", "الصور") },
            { value: "pricing", label: t("Pricing", "التسعير") },
            {
              value: "guide",
              label: t("Amenities and guide", "المميزات والدليل"),
            },
          ]}
        />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-5">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <div data-part="details" className={shown("details")}>
            <Details {...part} />
          </div>
          <div data-part="photos" className={shown("photos")}>
            <Photos {...part} />
          </div>
          <div data-part="guide" className={shown("guide")}>
            <Amenities {...part} />
            <Guide {...part} />
          </div>
        </div>
        <div data-part="pricing" className={shown("pricing")}>
          <Pricing {...part} />
          <Visibility {...part} />
        </div>
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-white p-4 max-lg:bottom-[76px] lg:-mx-8 lg:px-8">
        <Actions>
          <Button type="submit" variant="primary" busy={save.isPending}>
            {apartment
              ? t("Publish changes", "نشر التعديلات")
              : t("Add apartment", "إضافة الشقة")}
          </Button>
          {apartment && (
            <Button type="submit" value="draft" busy={save.isPending}>
              {t("Save draft", "حفظ كمسودة")}
            </Button>
          )}
          {apartment && (
            <Button variant="danger" onClick={() => setDeleting(true)}>
              {t("Delete apartment", "حذف الشقة")}
            </Button>
          )}
        </Actions>
      </div>
      {deleting && (
        <ConfirmDialog
          title={t("Delete apartment", "حذف الشقة")}
          text={t(
            "This can't be undone. An apartment with upcoming bookings can't be deleted, so hide it instead.",
            "لا يمكن التراجع عن الحذف. الشقة التي لديها حجوزات قادمة لا تُحذف، ويمكن إخفاؤها بدلًا من ذلك.",
          )}
          submit={t("Delete", "حذف")}
          busy={remove.isPending}
          onClose={() => setDeleting(false)}
          onSubmit={() => remove.mutate()}
        />
      )}
    </form>
  );
};

const EditApartment = () => {
  const { t, day } = useI18n();
  const title = useApartmentTitle();
  const { id } = useParams();
  const query = useGet<Apartment>(
    `/apartments/manage/${id}`,
    undefined,
    Boolean(id),
  );
  const apartment = query.data?._id === id ? query.data : undefined;
  return (
    <Page
      title={
        apartment
          ? t(`Edit ${title(apartment)}`, `تعديل ${title(apartment)}`)
          : id
            ? t("Edit apartment", "تعديل الشقة")
            : t("Add apartment", "إضافة شقة")
      }
      subtitle={
        apartment
          ? t(
              `Changes show in the app after publishing · Last edited ${day(apartment.updatedAt)}`,
              `تظهر التعديلات في التطبيق بعد النشر · آخر تعديل: ${day(apartment.updatedAt)}`,
            )
          : undefined
      }
      back="/apartments"
    >
      {id ? (
        <Load query={query}>
          {() =>
            apartment ? (
              <Editor key={apartment._id} apartment={apartment} />
            ) : (
              <Loading />
            )
          }
        </Load>
      ) : (
        <Editor key="new" />
      )}
    </Page>
  );
};

export default EditApartment;
