import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "../../components/Button";
import { ExportButton } from "../../components/ExportButton";
import { Checkbox, TextField } from "../../components/fields";
import { CardLines, Table } from "../../components/Table";
import {
  Actions,
  Avatar,
  Badge,
  Empty,
  Kpi,
  KpiGrid,
  Load,
  Ltr,
  Pagination,
  Pills,
  StatusBadge,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { useAuth } from "../../lib/auth";
import { useGet } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { ID_STATUSES } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import type { GuestRow, Page as List } from "../../lib/types";

type Answer = List<"guests", GuestRow> & {
  stats: {
    accounts: number;
    newThisMonth: number;
    booked: number;
    returning: number;
    idsToReview: number;
  };
};

const Guests = () => {
  const { t, number, money, ago, count } = useI18n();
  const { can } = useAuth();
  const navigate = useNavigate();
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const { tab, q, page, set, setPage } = useListState({ tab: "all", q: "" });
  const query = useGet<Answer>("/guests/manage", { tab, q, page });
  const stats = query.data?.stats;
  const guests = Object.entries(chosen);
  const pick = (guest: GuestRow) =>
    setChosen(({ [guest._id]: old, ...rest }) =>
      old === undefined ? { ...rest, [guest._id]: guest.fullName } : rest,
    );
  const status = (guest: GuestRow) =>
    guest.status === "blocked" ? (
      <Badge tone="danger">{t("Blocked", "محظور")}</Badge>
    ) : (
      <Badge tone="success">{t("Active", "نشط")}</Badge>
    );
  const seen = (guest: GuestRow) =>
    guest.lastSeenAt ? ago(guest.lastSeenAt) : "–";
  return (
    <Page
      title={t("Guest accounts", "حسابات الضيوف")}
      subtitle={
        stats &&
        t(
          `${count(stats.accounts, "account")} registered in the app`,
          `${count(stats.accounts, "account")} في التطبيق`,
        )
      }
    >
      {stats && (
        <KpiGrid>
          <Kpi
            icon="user-plus"
            label={t("New accounts this month", "حسابات جديدة هذا الشهر")}
            value={number(stats.newThisMonth)}
          />
          <Kpi
            icon="calendar-check"
            label={t("Guests who booked", "ضيوف أتموا حجزًا")}
            value={number(stats.booked)}
          />
          <Kpi
            icon="users"
            label={t("Returning guests", "ضيوف متكررون")}
            value={number(stats.returning)}
          />
          <Kpi
            icon="shield-check"
            label={t("IDs waiting for review", "هويات بانتظار المراجعة")}
            value={number(stats.idsToReview)}
          />
        </KpiGrid>
      )}
      <Toolbar>
        <Pills
          value={tab}
          onChange={(next) => set({ tab: next })}
          options={[
            { value: "all", label: t("All", "الكل") },
            { value: "new", label: t("New", "جدد") },
            { value: "returning", label: t("Returning", "متكررون") },
            { value: "blocked", label: t("Blocked", "محظورون") },
          ]}
        />
        <Actions>
          <ExportButton path="/reports/guests.xlsx">
            {t("Export Excel", "تصدير Excel")}
          </ExportButton>
          {can("content:edit") && (
            <Button
              variant="primary"
              icon="bell"
              disabled={!guests.length}
              onClick={() =>
                void navigate("/notifications", { state: { guests } })
              }
            >
              {t("Notify selected guests", "إرسال إشعار للمحددين")}
              {guests.length > 0 && ` (${number(guests.length)})`}
            </Button>
          )}
        </Actions>
      </Toolbar>
      <TextField
        label={t("Search", "بحث")}
        type="search"
        value={q}
        onChange={(next) => set({ q: next })}
        placeholder={t("Name, email or phone", "الاسم أو البريد أو الهاتف")}
        className="lg:max-w-sm"
      />
      <Load query={query}>
        {(data) => (
          <div className="flex flex-col gap-4">
            <Table
              rows={data.guests}
              id={(row) => row._id}
              href={(row) => `/guests/${row._id}`}
              minWidth={960}
              columns={[
                {
                  width: "20px",
                  cell: (row) => (
                    <Checkbox
                      checked={row._id in chosen}
                      onChange={() => pick(row)}
                      label={t(
                        `Select ${row.fullName}`,
                        `تحديد ${row.fullName}`,
                      )}
                      hideLabel
                    />
                  ),
                },
                {
                  title: t("Guest", "الضيف"),
                  width: "1.6fr",
                  cell: (row) => (
                    <span className="flex items-center gap-3">
                      <Avatar name={row.fullName || row.email} size={36} />
                      <span className="min-w-0">
                        <Link
                          to={`/guests/${row._id}`}
                          className="block font-medium"
                        >
                          {row.fullName || t("No name yet", "بدون اسم")}
                        </Link>
                        <span className="block text-caption text-muted">
                          <Ltr>{row.email}</Ltr>
                        </span>
                      </span>
                    </span>
                  ),
                },
                {
                  title: t("Bookings", "الحجوزات"),
                  width: "80px",
                  cell: (row) => number(row.bookings),
                },
                {
                  title: t("Total paid", "إجمالي المدفوع"),
                  width: "120px",
                  cell: (row) => (
                    <span className="font-medium">{money(row.totalPaid)}</span>
                  ),
                },
                {
                  title: t("ID", "الهوية"),
                  width: "120px",
                  cell: (row) => (
                    <StatusBadge status={ID_STATUSES[row.idStatus]} />
                  ),
                },
                {
                  title: t("Last seen", "آخر ظهور"),
                  width: "130px",
                  cell: seen,
                },
                { title: t("Status", "الحالة"), width: "90px", cell: status },
              ]}
              card={(row) => (
                <CardLines
                  title={
                    <span className="flex items-center gap-3">
                      <Checkbox
                        checked={row._id in chosen}
                        onChange={() => pick(row)}
                        label={t(
                          `Select ${row.fullName}`,
                          `تحديد ${row.fullName}`,
                        )}
                        hideLabel
                      />
                      <Link to={`/guests/${row._id}`}>
                        {row.fullName || row.email}
                      </Link>
                    </span>
                  }
                  badge={<StatusBadge status={ID_STATUSES[row.idStatus]} />}
                  line={<Ltr>{row.email}</Ltr>}
                  start={`${count(row.bookings, "booking")} · ${seen(row)}`}
                  end={money(row.totalPaid)}
                />
              )}
              empty={<Empty>{t("No guests here", "لا يوجد ضيوف هنا")}</Empty>}
            />
            {data.total > 0 && (
              <Pagination
                page={page}
                pages={data.pages}
                total={data.total}
                shown={data.guests.length}
                size={10}
                onChange={setPage}
              />
            )}
          </div>
        )}
      </Load>
    </Page>
  );
};

export default Guests;
