import { useState } from "react";
import { useNavigate } from "react-router";
import { Dialog } from "../../components/Dialog";
import { SelectField, TextField } from "../../components/fields";
import { Notice, Pills, Row } from "../../components/ui";
import { api } from "../../lib/api";
import { useGet, useSave } from "../../lib/data";
import { today } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { PAYMENT_METHODS } from "../../lib/labels";
import { useOptions } from "../../lib/options";
import type { Car, CarBooking, PaymentMethod } from "../../lib/types";

type Place = CarBooking["from"];

const PlaceFields = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Place;
  onChange: (value: Place) => void;
}) => {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3">
      <SelectField
        label={label}
        value={value.type}
        onChange={(type) => onChange({ ...value, type })}
        options={[
          { value: "address", label: t("Address", "عنوان") },
          { value: "airport", label: t("Airport", "مطار") },
        ]}
      />
      <TextField
        label={t("Place", "المكان")}
        value={value.text}
        onChange={(text) => onChange({ ...value, text })}
        placeholder={
          value.type === "airport"
            ? t("Cairo Airport, Terminal 3", "مطار القاهرة، مبنى 3")
            : t("Street and area", "الشارع والمنطقة")
        }
        required
      />
    </div>
  );
};

export const NewCarBooking = ({ onClose }: { onClose: () => void }) => {
  const { t, money, count, pick } = useI18n();
  const navigate = useNavigate();
  const { data: cars } = useGet<Car[]>("/cars/manage");
  const methods = useOptions<PaymentMethod>(PAYMENT_METHODS);
  const [form, setForm] = useState({
    guestName: "",
    guestPhone: "",
    guestEmail: "",
    carId: "",
    service: "with_driver" as CarBooking["service"],
    pickUp: "",
    dropOff: "",
    from: { type: "address", text: "" } as Place,
    to: { type: "address", text: "" } as Place,
    paidWith: "" as PaymentMethod | "",
  });
  const set = (next: Partial<typeof form>) => setForm({ ...form, ...next });
  const car = cars?.find(({ _id }) => _id === form.carId);
  const services = [
    ...(!car || car.priceWithDriver
      ? [{ value: "with_driver" as const, label: t("With driver", "مع سائق") }]
      : []),
    ...(!car || car.priceSelfDrive
      ? [{ value: "self_drive" as const, label: t("Self-drive", "بدون سائق") }]
      : []),
  ];
  const ready = Boolean(
    car?.visible && form.pickUp && form.dropOff > form.pickUp,
  );
  const quote = useGet<{ days: number; total: number }>(
    `/cars/${form.carId}/quote`,
    {
      service: form.service,
      pickUp: form.pickUp,
      dropOff: form.dropOff,
      airport: form.from.type === "airport" || form.to.type === "airport",
    },
    ready,
  );
  const save = useSave(
    () =>
      api.post<CarBooking>("/car-bookings/manage", {
        ...form,
        paidWith: form.paidWith || undefined,
      }),
    {
      done: t("Booking created", "تم إنشاء الحجز"),
      onDone: ({ _id }) => void navigate(`/car-bookings/${_id}`),
    },
  );
  return (
    <Dialog
      title={t("New car booking", "حجز سيارة جديد")}
      subtitle={t(
        "For bookings that come by phone or WhatsApp",
        "للحجوزات التي تصل بالهاتف أو واتساب",
      )}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Create booking", "إنشاء الحجز")}
      busy={save.isPending}
    >
      <TextField
        label={t("Guest name", "اسم الضيف")}
        placeholder={t("e.g. Salma Ahmed", "مثال: سلمى أحمد")}
        value={form.guestName}
        onChange={(guestName) => set({ guestName })}
        error={save.error?.field("guestName")}
        minLength={2}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t("Phone", "الهاتف")}
          type="tel"
          dir="ltr"
          placeholder="01X XXXX XXXX"
          value={form.guestPhone}
          onChange={(guestPhone) => set({ guestPhone })}
          error={save.error?.field("guestPhone")}
          minLength={5}
          required
        />
        <TextField
          label={t("Email (optional)", "البريد الإلكتروني (اختياري)")}
          type="email"
          dir="ltr"
          value={form.guestEmail}
          onChange={(guestEmail) => set({ guestEmail })}
        />
      </div>
      <SelectField
        label={t("Car", "السيارة")}
        value={form.carId}
        onChange={(carId) => {
          const chosen = cars?.find(({ _id }) => _id === carId);
          set({
            carId,
            service: chosen?.priceWithDriver ? "with_driver" : "self_drive",
          });
        }}
        placeholder={t("Choose car", "اختر السيارة")}
        options={(cars ?? []).map((item) => ({
          value: item._id,
          label: `${pick(item.name)} ${item.modelYear}`,
        }))}
        required
      />
      <Pills
        value={form.service}
        onChange={(service) => set({ service })}
        options={services}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t("Pickup", "الاستلام")}
          type="datetime-local"
          min={`${today()}T00:00`}
          value={form.pickUp}
          onChange={(pickUp) => set({ pickUp })}
          required
        />
        <TextField
          label={t("Drop-off", "التسليم")}
          type="datetime-local"
          min={form.pickUp || `${today()}T00:00`}
          value={form.dropOff}
          onChange={(dropOff) => set({ dropOff })}
          required
        />
      </div>
      <PlaceFields
        label={t("From", "من")}
        value={form.from}
        onChange={(from) => set({ from })}
      />
      <PlaceFields
        label={t("To", "إلى")}
        value={form.to}
        onChange={(to) => set({ to })}
      />
      <SelectField
        label={t("Payment", "الدفع")}
        value={form.paidWith}
        onChange={(paidWith) => set({ paidWith })}
        placeholder={t("Not paid yet", "لم يُدفع بعد")}
        options={methods}
      />
      {ready && quote.error && !quote.isFetching && (
        <Notice tone="warning">{quote.error.message}</Notice>
      )}
      {ready && quote.data && !quote.error && (
        <Row label={count(quote.data.days, "day")} strong>
          {money(quote.data.total)}
        </Row>
      )}
    </Dialog>
  );
};
