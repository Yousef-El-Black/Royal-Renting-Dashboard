import { useState } from "react";
import { useNavigate } from "react-router";
import { Dialog } from "../../components/Dialog";
import { NumberField, SelectField, TextField } from "../../components/fields";
import { Notice, Row } from "../../components/ui";
import { api } from "../../lib/api";
import { useGet, useSave } from "../../lib/data";
import { addDays, today } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { PAYMENT_METHODS } from "../../lib/labels";
import { useApartmentOptions, useOptions } from "../../lib/options";
import type { BookingDetails, PaymentMethod, Rules } from "../../lib/types";

type Quote = { nightCount: number; total: number };

export const NewBooking = ({ onClose }: { onClose: () => void }) => {
  const { t, money, count } = useI18n();
  const navigate = useNavigate();
  const apartments = useApartmentOptions();
  const methods = useOptions<PaymentMethod>(PAYMENT_METHODS);
  const { data: rules } = useGet<Rules>("/booking-rules");
  const [form, setForm] = useState({
    guestName: "",
    guestPhone: "",
    guestEmail: "",
    apartmentId: "",
    checkIn: "",
    checkOut: "",
    adults: 1 as number | null,
    children: 0 as number | null,
    paidWith: "" as PaymentMethod | "",
  });
  const set = (next: Partial<typeof form>) => setForm({ ...form, ...next });
  const ready = Boolean(
    form.apartmentId && form.checkIn && form.checkOut > form.checkIn,
  );
  const quote = useGet<Quote>(
    `/apartments/${form.apartmentId}/quote`,
    {
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      guests: (form.adults ?? 1) + (form.children ?? 0),
    },
    ready,
  );
  const save = useSave(
    () =>
      api.post<BookingDetails>("/bookings/manage", {
        ...form,
        adults: form.adults ?? 1,
        children: form.children ?? 0,
        paidWith: form.paidWith || undefined,
      }),
    {
      done: t("Booking created", "تم إنشاء الحجز"),
      onDone: ({ _id }) => void navigate(`/bookings/${_id}`),
    },
  );
  const error = (name: string) => save.error?.field(name);
  return (
    <Dialog
      title={t("New booking", "حجز جديد")}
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
        error={error("guestName")}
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
          error={error("guestPhone")}
          minLength={5}
          required
        />
        <TextField
          label={t("Email (optional)", "البريد الإلكتروني (اختياري)")}
          type="email"
          dir="ltr"
          value={form.guestEmail}
          onChange={(guestEmail) => set({ guestEmail })}
          error={error("guestEmail")}
        />
      </div>
      <SelectField
        label={t("Apartment", "الشقة")}
        value={form.apartmentId}
        onChange={(apartmentId) => set({ apartmentId })}
        placeholder={t("Choose apartment", "اختر الشقة")}
        options={apartments}
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label={t("Check-in", "الوصول")}
          type="date"
          min={today()}
          value={form.checkIn}
          onChange={(checkIn) =>
            set({
              checkIn,
              ...(checkIn &&
                form.checkOut <= checkIn && { checkOut: addDays(checkIn, 1) }),
            })
          }
          required
        />
        <TextField
          label={t("Check-out", "المغادرة")}
          type="date"
          min={form.checkIn ? addDays(form.checkIn, 1) : today()}
          value={form.checkOut}
          onChange={(checkOut) => set({ checkOut })}
          required
        />
        <NumberField
          label={t("Adults", "البالغون")}
          min={1}
          value={form.adults}
          onChange={(adults) => set({ adults })}
          required
        />
        <NumberField
          label={t("Children", "الأطفال")}
          min={0}
          value={form.children}
          onChange={(children) => set({ children })}
        />
      </div>
      <SelectField
        label={t("Payment", "الدفع")}
        value={form.paidWith}
        onChange={(paidWith) => set({ paidWith })}
        placeholder={t("Not paid yet", "لم يُدفع بعد")}
        options={methods}
        hint={
          !form.paidWith && rules
            ? t(
                `The dates are held for ${count(rules.paymentMinutes, "minute")}. Record the payment before then.`,
                `تُحجز المواعيد لمدة ${count(rules.paymentMinutes, "minute")}. سجّل الدفع قبل انتهائها.`,
              )
            : undefined
        }
      />
      {ready && quote.error && !quote.isFetching && (
        <Notice tone="warning">{quote.error.message}</Notice>
      )}
      {ready && quote.data && !quote.error && (
        <Row label={count(quote.data.nightCount, "night")} strong>
          {money(quote.data.total)}
        </Row>
      )}
    </Dialog>
  );
};
