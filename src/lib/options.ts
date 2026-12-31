import { useAuth } from "./auth";
import { useGet } from "./data";
import { addDays, today } from "./format";
import { useI18n, type Words } from "./i18n";
import type { Calendar } from "./types";

// Every apartment, also for staff who can't open the Apartments page.
export const useApartmentOptions = () => {
  const { can } = useAuth();
  const { data } = useGet<Calendar>(
    "/calendar",
    { from: today(), to: addDays(today(), 1) },
    can("bookings:manage"),
  );
  return (data?.apartments ?? []).map(({ _id, title }) => ({
    value: _id,
    label: title,
  }));
};

export const useOptions = <T extends string>(labels: Record<T, Words>) => {
  const { label } = useI18n();
  return (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: label(labels[value]),
  }));
};

// A chat in WhatsApp. Egyptian numbers are saved without the country code.
export const whatsappLink = (phone: string) => {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  return `https://wa.me/${/^01\d{9}$/.test(digits) ? `2${digits}` : digits}`;
};
