import { useState } from "react";
import { Button, IconButton } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import {
  emptyText,
  LocalFields,
  NumberField,
  SelectField,
  TextField,
  ToggleRow,
} from "../../components/fields";
import { PhotoGrid } from "../../components/PhotoGrid";
import { ConfirmDialog } from "../../components/ReasonDialog";
import { Divider } from "../../components/ui";
import { api } from "../../lib/api";
import { useGet, useSave } from "../../lib/data";
import { today } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { removeAt, replaceAt } from "../../lib/list";
import type { Car, CarType } from "../../lib/types";

export const CarDialog = ({
  car,
  onClose,
}: {
  car?: Car;
  onClose: () => void;
}) => {
  const { t, pick } = useI18n();
  const { data: types } = useGet<CarType[]>("/car-types/manage");
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    name: car?.name ?? emptyText(),
    typeId: car?.typeId ?? "",
    modelYear: (car?.modelYear ?? Number(today().slice(0, 4))) as number | null,
    seats: (car?.seats ?? 4) as number | null,
    gearbox: car?.gearbox ?? ("automatic" as const),
    airConditioning: car?.airConditioning ?? true,
    description: car?.description ?? emptyText(),
    color: car?.color ?? emptyText(),
    plate: car?.plate ?? "",
    priceWithDriver: car?.priceWithDriver ?? null,
    priceSelfDrive: car?.priceSelfDrive ?? null,
    includes: car?.includes ?? [],
    photos: car?.photos ?? [],
    visible: car?.visible ?? true,
  });
  const set = (next: Partial<typeof form>) =>
    setForm((old) => ({ ...old, ...next }));
  const save = useSave(
    () => {
      const { photos, ...body } = form;
      const input = { ...body, photoIds: photos.map(({ imageId }) => imageId) };
      return car
        ? api.put(`/cars/${car._id}`, input)
        : api.post("/cars", input);
    },
    { done: t("Saved", "تم الحفظ"), onDone: onClose },
  );
  const remove = useSave(() => api.delete(`/cars/${car?._id}`), {
    done: t("Car deleted", "تم حذف السيارة"),
    onDone: onClose,
  });
  if (deleting) {
    return (
      <ConfirmDialog
        title={t("Delete car", "حذف السيارة")}
        text={t(
          "This can't be undone. A car with upcoming bookings can't be deleted, so hide it instead.",
          "لا يمكن التراجع عن الحذف. السيارة التي لديها حجوزات قادمة لا تُحذف، ويمكن إخفاؤها بدلًا من ذلك.",
        )}
        submit={t("Delete", "حذف")}
        busy={remove.isPending}
        onClose={() => setDeleting(false)}
        onSubmit={() => remove.mutate()}
      />
    );
  }
  return (
    <Dialog
      title={
        car
          ? t("Edit car", "تعديل السيارة")
          : t("Add a new car", "إضافة سيارة جديدة")
      }
      subtitle={t(
        "Photos, specs, price and what is included",
        "الصور والمواصفات والسعر وما يشمله الإيجار",
      )}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save", "حفظ")}
      busy={save.isPending}
      wide
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <LocalFields
          label={{ en: "Name", ar: "الاسم" }}
          value={form.name}
          onChange={(name) => set({ name })}
          required
        />
        <SelectField
          label={t("Type", "النوع")}
          value={form.typeId}
          onChange={(typeId) => set({ typeId })}
          placeholder={t("Choose type", "اختر النوع")}
          options={(types ?? []).map(({ _id, name }) => ({
            value: _id,
            label: pick(name),
          }))}
          required
        />
        <NumberField
          label={t("Model year", "سنة الصنع")}
          min={1950}
          max={2100}
          value={form.modelYear}
          onChange={(modelYear) => set({ modelYear })}
          required
        />
        <NumberField
          label={t("Seats", "عدد الركاب")}
          min={1}
          max={60}
          value={form.seats}
          onChange={(seats) => set({ seats })}
          required
        />
        <SelectField
          label={t("Gearbox", "ناقل الحركة")}
          value={form.gearbox}
          onChange={(gearbox) => set({ gearbox })}
          options={[
            { value: "automatic", label: t("Automatic", "أوتوماتيك") },
            { value: "manual", label: t("Manual", "عادي") },
          ]}
        />
        <NumberField
          label={t("With driver / day, EGP", "مع سائق / اليوم بالجنيه")}
          min={1}
          value={form.priceWithDriver}
          onChange={(priceWithDriver) => set({ priceWithDriver })}
          hint={t("Empty = not offered", "فارغ = غير متاح")}
        />
        <NumberField
          label={t("Self-drive / day, EGP", "بدون سائق / اليوم بالجنيه")}
          min={1}
          value={form.priceSelfDrive}
          onChange={(priceSelfDrive) => set({ priceSelfDrive })}
          hint={t("Empty = not offered", "فارغ = غير متاح")}
        />
        <LocalFields
          label={{ en: "Colour", ar: "اللون" }}
          value={form.color}
          onChange={(color) => set({ color })}
        />
        <LocalFields
          label={{ en: "Short description", ar: "وصف قصير" }}
          value={form.description}
          onChange={(description) => set({ description })}
        />
        <TextField
          label={t("Plate (staff only)", "اللوحة (للفريق فقط)")}
          value={form.plate}
          onChange={(plate) => set({ plate })}
          maxLength={20}
        />
      </div>
      <ToggleRow
        label={t("Air conditioning", "تكييف")}
        checked={form.airConditioning}
        onChange={(airConditioning) => set({ airConditioning })}
      />
      <ToggleRow
        label={t("Live in the app", "ظاهرة في التطبيق")}
        checked={form.visible}
        onChange={(visible) => set({ visible })}
      />
      <Divider />
      <h3 className="font-semibold">{t("Photos", "الصور")}</h3>
      <PhotoGrid
        photos={form.photos}
        onChange={(photos) => set({ photos })}
        create={(image) => image}
      />
      <Divider />
      <h3 className="font-semibold">
        {t("Included in the price", "يشمل السعر")}
      </h3>
      {form.includes.map((item, index) => (
        <div key={index} className="flex items-end gap-2">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <LocalFields
              label={{ en: "Text", ar: "النص" }}
              value={item}
              onChange={(value) =>
                set({ includes: replaceAt(form.includes, index, value) })
              }
              required
            />
          </div>
          <IconButton
            icon="trash"
            label={t("Remove", "حذف")}
            onClick={() => set({ includes: removeAt(form.includes, index) })}
          />
        </div>
      ))}
      <div className="flex justify-between">
        <Button
          small
          icon="plus"
          onClick={() => set({ includes: [...form.includes, emptyText()] })}
        >
          {t("Add", "إضافة")}
        </Button>
        {car && (
          <Button
            small
            variant="text"
            className="text-danger"
            onClick={() => setDeleting(true)}
          >
            {t("Delete car", "حذف السيارة")}
          </Button>
        )}
      </div>
    </Dialog>
  );
};
