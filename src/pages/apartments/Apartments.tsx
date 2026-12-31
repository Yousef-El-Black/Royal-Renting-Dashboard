import { useState } from "react";
import { Link } from "react-router";
import { Button, ButtonLink } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { TextField, Toggle, ToggleRow } from "../../components/fields";
import { CardLines, Table } from "../../components/Table";
import {
  Actions,
  Badge,
  Empty,
  Load,
  MoveButtons,
  Pagination,
  Pills,
  Thumb,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { addDays, listDays, today } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { move } from "../../lib/list";
import { useListState } from "../../lib/listState";
import type { Apartment, Area, Calendar, Page as List } from "../../lib/types";

const SIZE = 10;
type Answer = List<"apartments", Apartment> & {
  counts: { all: number; live: number; hidden: number };
};

export const useApartmentTitle = () => {
  const { lang } = useI18n();
  return ({ details }: Pick<Apartment, "details">) =>
    details.find((detail) => detail.lang === lang)?.title ||
    details.find(({ title }) => title)?.title ||
    "–";
};

// Nights taken this month, from the calendar. Maintenance doesn't count.
const useOccupancy = () => {
  const { can } = useAuth();
  const from = `${today().slice(0, 7)}-01`;
  const to = `${addDays(from, 31).slice(0, 7)}-01`;
  const { data } = useGet<Calendar>(
    "/calendar",
    { from, to },
    can("bookings:manage"),
  );
  if (!data) return null;
  return new Map(
    data.apartments.map(({ _id, entries }) => {
      const days = listDays(from, to);
      const has = (day: string, taken: boolean) =>
        entries.some(
          (entry) =>
            entry.type !== "change" &&
            (entry.type === "booking" || entry.status === "website_booking") ===
              taken &&
            entry.from <= day &&
            day < entry.to,
        );
      const booked = days.filter((day) => has(day, true)).length;
      const closed = days.filter((day) => has(day, false)).length;
      const open = days.length - closed;
      return [_id, open ? Math.round((booked / open) * 100) : 0];
    }),
  );
};

const OrderDialog = ({ onClose }: { onClose: () => void }) => {
  const { t } = useI18n();
  const title = useApartmentTitle();
  // At most 50 fit in one answer, so longer lists are read in parts.
  const first = useGet<Answer>("/apartments/manage", { limit: 50, page: 1 });
  const second = useGet<Answer>(
    "/apartments/manage",
    { limit: 50, page: 2 },
    (first.data?.pages ?? 1) > 1,
  );
  const [order, setOrder] = useState<Apartment[] | null>(null);
  const list = order ?? [
    ...(first.data?.apartments ?? []),
    ...(second.data?.apartments ?? []),
  ];
  const waiting = (first.data?.pages ?? 1) > 1 && !second.data;
  const save = useSave(
    () => api.put("/apartments/order", { ids: list.map(({ _id }) => _id) }),
    { done: t("Order saved", "تم حفظ الترتيب"), onDone: onClose },
  );
  return (
    <Dialog
      title={t("Order in the app", "ترتيب الظهور في التطبيق")}
      subtitle={t(
        "The first apartments show first in “Recommended”.",
        "الشقق الأولى تظهر أولًا في ترتيب «الموصى به».",
      )}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save order", "حفظ الترتيب")}
      disabled={!order || waiting}
      busy={save.isPending}
    >
      <Load query={first}>
        {() => (
          <ol className="divide-y divide-line rounded-md border border-line">
            {list.map((apartment, index) => (
              <li
                key={apartment._id}
                className="flex items-center gap-3 px-3 py-2"
              >
                <Thumb src={apartment.photos[0]?.url} />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {title(apartment)}
                </span>
                <MoveButtons
                  index={index}
                  count={list.length}
                  onMove={(to) => setOrder(move(list, index, to))}
                />
              </li>
            ))}
          </ol>
        )}
      </Load>
    </Dialog>
  );
};

const Apartments = () => {
  const { t, number, money, count, pick } = useI18n();
  const title = useApartmentTitle();
  const [ordering, setOrdering] = useState(false);
  const { status, q, page, set, setPage } = useListState({
    status: "all",
    q: "",
  });
  const query = useGet<Answer>("/apartments/manage", {
    status,
    q,
    page,
    limit: SIZE,
  });
  const { data: areas } = useGet<Area[]>("/areas/manage");
  const occupancy = useOccupancy();
  const save = useSave(
    ({ id, ...change }: { id: string } & Partial<Apartment>) =>
      api.put(`/apartments/${id}`, change),
    { done: t("Saved", "تم الحفظ") },
  );
  const area = ({ areaId }: Apartment) =>
    pick(areas?.find(({ _id }) => _id === areaId)?.name);
  const counts = query.data?.counts;
  const label = (text: string, value?: number) =>
    value === undefined ? text : `${text} (${number(value)})`;
  return (
    <Page
      title={t("Apartments", "الشقق")}
      subtitle={
        counts &&
        t(
          `${count(counts.all, "apartment")} · ${number(counts.live)} live in the app`,
          `${count(counts.all, "apartment")} · ${number(counts.live)} ظاهرة في التطبيق`,
        )
      }
    >
      <Toolbar>
        <Pills
          value={status}
          onChange={(next) => set({ status: next })}
          options={[
            { value: "all", label: label(t("All", "الكل"), counts?.all) },
            { value: "live", label: label(t("Live", "ظاهرة"), counts?.live) },
            {
              value: "hidden",
              label: label(t("Hidden", "مخفية"), counts?.hidden),
            },
          ]}
        />
        <Actions>
          <Button icon="menu" onClick={() => setOrdering(true)}>
            {t("Order in the app", "ترتيب الظهور في التطبيق")}
          </Button>
          <ButtonLink to="/apartments/new" variant="primary" icon="plus">
            {t("Add apartment", "إضافة شقة")}
          </ButtonLink>
        </Actions>
      </Toolbar>
      <TextField
        label={t("Search", "بحث")}
        type="search"
        value={q}
        onChange={(next) => set({ q: next })}
        placeholder={t("Name or address", "الاسم أو العنوان")}
        className="lg:max-w-sm"
      />
      <Load query={query}>
        {({ apartments, total, pages }) => (
          <div className="flex flex-col gap-4">
            <Table
              rows={apartments}
              id={(row) => row._id}
              href={(row) => `/apartments/${row._id}`}
              minWidth={980}
              columns={[
                {
                  title: t("Apartment", "الشقة"),
                  width: "1.8fr",
                  cell: (row) => (
                    <span className="flex items-center gap-3">
                      <Thumb src={row.photos[0]?.url} />
                      <span className="min-w-0">
                        <Link
                          to={`/apartments/${row._id}`}
                          className="block font-medium"
                        >
                          {title(row)}
                        </Link>
                        <span className="block text-caption text-muted">
                          {area(row)}
                          {row.draft &&
                            ` · ${t("Unpublished changes", "تعديلات لم تُنشر")}`}
                        </span>
                      </span>
                    </span>
                  ),
                },
                {
                  title: t("Rooms", "الغرف"),
                  width: "60px",
                  cell: (row) => row.bedrooms,
                },
                {
                  title: t("Night", "الليلة"),
                  width: "100px",
                  cell: (row) => (
                    <span className="font-medium">{money(row.price)}</span>
                  ),
                },
                {
                  title: t("Weekend", "نهاية الأسبوع"),
                  width: "110px",
                  cell: (row) =>
                    row.weekendPrice ? money(row.weekendPrice) : "–",
                },
                {
                  title: t("Rating", "التقييم"),
                  width: "70px",
                  cell: (row) => (row.ratingCount ? row.ratingAverage : "–"),
                },
                ...(occupancy
                  ? [
                      {
                        title: t("This month", "إشغال الشهر"),
                        width: "90px",
                        cell: (row: Apartment) =>
                          `${occupancy.get(row._id) ?? 0}%`,
                      },
                    ]
                  : []),
                {
                  title: t("Featured", "مميّزة"),
                  width: "64px",
                  cell: (row) => (
                    <Toggle
                      label={t("Featured", "مميّزة")}
                      checked={row.featured}
                      onChange={(featured) =>
                        save.mutate({ id: row._id, featured })
                      }
                    />
                  ),
                },
                {
                  title: t("In app", "في التطبيق"),
                  width: "70px",
                  cell: (row) => (
                    <Toggle
                      label={t("In app", "في التطبيق")}
                      checked={row.visible}
                      onChange={(visible) =>
                        save.mutate({ id: row._id, visible })
                      }
                    />
                  ),
                },
              ]}
              card={(row) => (
                <>
                  <CardLines
                    title={
                      <span className="flex items-center gap-3">
                        <Thumb src={row.photos[0]?.url} />
                        <Link to={`/apartments/${row._id}`}>{title(row)}</Link>
                      </span>
                    }
                    badge={
                      occupancy && <Badge>{occupancy.get(row._id) ?? 0}%</Badge>
                    }
                    start={area(row)}
                    foot={
                      row.draft && t("Unpublished changes", "تعديلات لم تُنشر")
                    }
                    end={t(
                      `${money(row.price)} / night`,
                      `${money(row.price)} / الليلة`,
                    )}
                  />
                  <ToggleRow
                    label={t("In app", "في التطبيق")}
                    checked={row.visible}
                    onChange={(visible) =>
                      save.mutate({ id: row._id, visible })
                    }
                  />
                </>
              )}
              empty={
                <Empty>{t("No apartments here", "لا توجد شقق هنا")}</Empty>
              }
            />
            {total > 0 && (
              <Pagination
                {...{ page, pages, total }}
                shown={apartments.length}
                size={SIZE}
                onChange={setPage}
              />
            )}
          </div>
        )}
      </Load>
      {ordering && <OrderDialog onClose={() => setOrdering(false)} />}
    </Page>
  );
};

export default Apartments;
