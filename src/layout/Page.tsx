import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { IconButton } from "../components/Button";
import { Icon } from "../components/Icon";
import { Ltr } from "../components/ui";
import { useAuth } from "../lib/auth";
import { useGet } from "../lib/data";
import { useI18n } from "../lib/i18n";
import type { Booking, CarBooking, Overview, Page as List } from "../lib/types";
import { needsAction } from "./needsAction";

// Closes a panel when the person clicks elsewhere or presses Esc.
const useClose = (open: boolean, close: () => void) => {
  useEffect(() => {
    if (!open) return;
    const click = (event: MouseEvent) => {
      if (!(event.target as Element).closest("[data-panel]")) close();
    };
    const key = (event: KeyboardEvent) => event.key === "Escape" && close();
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("keydown", key);
    };
  });
};

const PANEL =
  "absolute end-0 top-12 z-30 flex w-[min(360px,calc(100vw-32px))] flex-col rounded-lg border border-line-strong bg-white p-2";

const Search = () => {
  const { t, range, day } = useI18n();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const wait = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(wait);
  }, [text]);
  const on = q.length > 1;
  const stays = useGet<List<"bookings", Booking>>(
    "/bookings/manage",
    { q },
    on,
  );
  const cars = useGet<List<"bookings", CarBooking>>(
    "/car-bookings/manage",
    { q },
    on,
  );
  useClose(on, () => setText(""));
  const results = [
    ...(stays.data?.bookings ?? []).slice(0, 5).map((booking) => ({
      ...booking,
      to: `/bookings/${booking._id}`,
      line: `${booking.apartment.title} · ${range(booking.checkIn, booking.checkOut)}`,
    })),
    ...(cars.data?.bookings ?? []).slice(0, 5).map((booking) => ({
      ...booking,
      to: `/car-bookings/${booking._id}`,
      line: `${booking.car.name} · ${day(booking.pickUpAt)}`,
    })),
  ];
  return (
    <div className="relative w-[280px]" data-panel>
      <Icon
        name="search"
        size={18}
        className="absolute start-3.5 top-3 text-icon"
      />
      <input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && results[0]) {
            void navigate(results[0].to);
            setText("");
          }
        }}
        placeholder={t(
          "Search booking no. or guest",
          "ابحث برقم الحجز أو اسم الضيف",
        )}
        aria-label={t(
          "Search booking no. or guest",
          "ابحث برقم الحجز أو اسم الضيف",
        )}
        className="h-[42px] w-full rounded-md border border-line bg-subtle ps-10 pe-3 outline-none focus:border-ink"
      />
      {on && (
        <div className={PANEL}>
          {results.map((booking) => (
            <Link
              key={booking._id}
              to={booking.to}
              onClick={() => setText("")}
              className="rounded-sm px-3 py-2 hover:bg-surface"
            >
              <div className="flex justify-between gap-3 font-medium">
                <span className="truncate">{booking.guestName}</span>
                <Ltr>{booking.number}</Ltr>
              </div>
              <div className="truncate text-caption text-muted">
                {booking.line}
              </div>
            </Link>
          ))}
          {!results.length && (
            <p className="px-3 py-2 text-muted">
              {stays.isFetching || cars.isFetching
                ? t("Searching", "جارٍ البحث")
                : t("No bookings match", "لا توجد حجوزات مطابقة")}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

const Bell = () => {
  const i18n = useI18n();
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  useClose(open, () => setOpen(false));
  const { data } = useGet<Overview>("/reports/overview");
  const tasks = data ? needsAction(data, i18n, can) : [];
  const { t, number } = i18n;
  return (
    <div className="relative" data-panel>
      <IconButton
        icon="bell"
        label={t("Needs action", "يحتاج إلى إجراء")}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="size-[42px]! rounded-md! border border-line text-ink!"
      />
      {tasks.length > 0 && (
        <span className="pointer-events-none absolute end-2.5 top-2.5 size-2 rounded-full bg-danger" />
      )}
      {open && (
        <div className={PANEL}>
          {tasks.map((task) => (
            <Link
              key={task.to + task.title}
              to={task.to}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between gap-3 rounded-sm px-3 py-2 hover:bg-surface"
            >
              <span>
                <span className="block font-medium">{task.title}</span>
                <span className="block text-caption text-muted">
                  {task.note}
                </span>
              </span>
              <span className="font-semibold">{number(task.count)}</span>
            </Link>
          ))}
          {!tasks.length && (
            <p className="px-3 py-2 text-muted">
              {t("Nothing needs your action", "لا يوجد ما يحتاج إلى إجراء")}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export const Page = ({
  title,
  subtitle,
  back,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  // The page above this one, for the arrow.
  back?: string;
  children: ReactNode;
}) => {
  const { t } = useI18n();
  const { can } = useAuth();
  useEffect(() => {
    document.title =
      typeof title === "string" ? `${title} · Royal Rent` : "Royal Rent";
  }, [title]);
  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 max-lg:sticky max-lg:top-0 max-lg:z-20 max-lg:bg-white lg:min-h-[99px] lg:px-8 lg:py-5">
        <div className="flex min-w-0 items-center gap-2">
          {back && (
            <Link
              to={back}
              aria-label={t("Back", "رجوع")}
              className="-ms-2 inline-flex size-9 shrink-0 items-center justify-center rounded-sm hover:bg-surface"
            >
              <Icon name="arrow-left" />
            </Link>
          )}
          <div className="min-w-0">
            <h1 className="font-title text-title font-semibold max-lg:truncate lg:text-heading">
              {title}
            </h1>
            {subtitle && <p className="text-muted max-lg:hidden">{subtitle}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {can("bookings:manage", "refunds:approve") && (
            <div className="max-lg:hidden">
              <Search />
            </div>
          )}
          <Bell />
        </div>
      </header>
      <div className="flex flex-col gap-4 p-4 lg:gap-6 lg:p-8">{children}</div>
    </>
  );
};
