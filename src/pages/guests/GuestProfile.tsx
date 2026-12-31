import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, ButtonLink } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { TextAreaField, TextField } from "../../components/fields";
import { ConfirmDialog } from "../../components/ReasonDialog";
import { CardLines, Table } from "../../components/Table";
import {
  Badge,
  Card,
  Empty,
  Kpi,
  KpiGrid,
  Load,
  Ltr,
  Notice,
  Row,
  StatusBadge,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { cairoDay } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { ID_STATUSES } from "../../lib/labels";
import { whatsappLink } from "../../lib/options";
import type { GuestProfile as Guest } from "../../lib/types";
import { bookingStatus } from "../bookings/Bookings";
import { carStatus } from "../cars/CarBookings";

const Stays = ({ guest }: { guest: Guest }) => {
  const { t, range, money } = useI18n();
  const rows = [
    ...guest.bookings.map((booking) => ({
      _id: booking._id,
      number: booking.number,
      unit: booking.apartment.title,
      from: booking.checkIn,
      to: booking.checkOut,
      total: booking.total,
      status: bookingStatus(booking),
      href: `/bookings/${booking._id}`,
    })),
    ...guest.carBookings.map((booking) => ({
      _id: booking._id,
      number: booking.number,
      unit: booking.car.name,
      from: cairoDay(booking.pickUpAt),
      to: cairoDay(booking.dropOffAt),
      total: booking.total,
      status: carStatus(booking),
      href: `/car-bookings/${booking._id}`,
    })),
  ].sort((a, b) => b.from.localeCompare(a.from));
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-title font-semibold">{t("Bookings", "حجوزاته")}</h2>
      <Table
        rows={rows}
        id={(row) => row._id}
        href={(row) => row.href}
        minWidth={620}
        columns={[
          {
            title: t("Booking no.", "رقم الحجز"),
            width: "95px",
            cell: (row) => (
              <Link to={row.href} className="font-medium">
                <Ltr>{row.number}</Ltr>
              </Link>
            ),
          },
          { title: t("Unit", "الوحدة"), width: "1fr", cell: (row) => row.unit },
          {
            title: t("Dates", "المواعيد"),
            width: "130px",
            cell: (row) => range(row.from, row.to),
          },
          {
            title: t("Total", "الإجمالي"),
            width: "100px",
            cell: (row) => money(row.total),
          },
          {
            title: t("Status", "الحالة"),
            width: "125px",
            cell: (row) => <StatusBadge status={row.status} />,
          },
        ]}
        card={(row) => (
          <CardLines
            title={<Link to={row.href}>{row.unit}</Link>}
            badge={<StatusBadge status={row.status} />}
            start={range(row.from, row.to)}
            end={money(row.total)}
            foot={<Ltr>{row.number}</Ltr>}
          />
        )}
        empty={<Empty>{t("No bookings yet", "لا توجد حجوزات بعد")}</Empty>}
      />
    </section>
  );
};

const Notes = ({ guest }: { guest: Guest }) => {
  const { t } = useI18n();
  const [notes, setNotes] = useState(guest.notes);
  const save = useSave(
    () => api.patch(`/guests/manage/${guest._id}`, { notes }),
    {
      done: t("Notes saved", "تم حفظ الملاحظات"),
    },
  );
  return (
    <Card
      title={t("Internal notes", "ملاحظات داخلية")}
      note={t("Not shown to the guest", "لا تظهر للضيف")}
    >
      <TextAreaField
        label={t("Notes", "الملاحظات")}
        rows={3}
        value={notes}
        onChange={setNotes}
      />
      <Button
        className="self-start"
        busy={save.isPending}
        disabled={notes === guest.notes}
        onClick={() => save.mutate()}
      >
        {t("Save notes", "حفظ الملاحظات")}
      </Button>
    </Card>
  );
};

const EditDialog = ({
  guest,
  onClose,
}: {
  guest: Guest;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [form, setForm] = useState({
    fullName: guest.fullName,
    phone: guest.phone,
    nationality: guest.nationality,
  });
  const set = (next: Partial<typeof form>) => setForm({ ...form, ...next });
  const save = useSave(() => api.patch(`/guests/manage/${guest._id}`, form), {
    done: t("Saved", "تم الحفظ"),
    onDone: onClose,
  });
  return (
    <Dialog
      title={t("Edit account details", "تعديل بيانات الحساب")}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save", "حفظ")}
      busy={save.isPending}
    >
      <TextField
        label={t("Name", "الاسم")}
        value={form.fullName}
        onChange={(fullName) => set({ fullName })}
        error={save.error?.field("fullName")}
        minLength={2}
        required
      />
      <TextField
        label={t("Phone", "الهاتف")}
        type="tel"
        dir="ltr"
        value={form.phone}
        onChange={(phone) => set({ phone })}
        error={save.error?.field("phone")}
      />
      <TextField
        label={t("Nationality", "الجنسية")}
        value={form.nationality}
        onChange={(nationality) => set({ nationality })}
      />
    </Dialog>
  );
};

const DeleteDialog = ({
  guest,
  onClose,
}: {
  guest: Guest;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [confirmName, setConfirmName] = useState("");
  const name = guest.fullName || guest.email;
  const remove = useSave(
    () => api.delete(`/guests/manage/${guest._id}`, { confirmName }),
    {
      done: t("Account deleted", "تم حذف الحساب"),
      onDone: () => void navigate("/guests", { replace: true }),
    },
  );
  return (
    <Dialog
      title={t("Delete guest account", "حذف حساب الضيف")}
      subtitle={t("This can't be undone", "لا يمكن التراجع عن هذا الإجراء")}
      onClose={onClose}
      onSubmit={() => remove.mutate()}
      submit={t("Delete account", "حذف الحساب")}
      danger
      disabled={confirmName.trim() !== name}
      busy={remove.isPending}
    >
      <Notice tone="danger">
        {t(
          "The account, ID document and saved apartments will be deleted. Payment records are kept for accounting. An account with an upcoming booking can't be deleted.",
          "ستُحذف بيانات الحساب وإثبات الهوية والشقق المحفوظة. تبقى سجلات المدفوعات للمحاسبة. لا يمكن حذف حساب لديه حجز قادم.",
        )}
      </Notice>
      <TextField
        label={t(`Type “${name}” to confirm`, `اكتب «${name}» للتأكيد`)}
        value={confirmName}
        onChange={setConfirmName}
        required
      />
    </Dialog>
  );
};

const Profile = ({ guest }: { guest: Guest }) => {
  const { t, money, number, count, day, ago, lang } = useI18n();
  const { can } = useAuth();
  const [dialog, setDialog] = useState<"edit" | "block" | "delete" | null>(
    null,
  );
  const blocked = guest.status === "blocked";
  const block = useSave(
    () =>
      api.patch(`/guests/manage/${guest._id}`, {
        status: blocked ? "active" : "blocked",
      }),
    {
      done: blocked
        ? t("Account unblocked", "تم رفع الحظر عن الحساب")
        : t("Account blocked", "تم حظر الحساب"),
      onDone: () => setDialog(null),
    },
  );
  const { stats } = guest;
  return (
    <>
      <KpiGrid>
        <Kpi
          icon="wallet"
          label={t("Total paid", "إجمالي المدفوع")}
          value={money(stats.totalPaid)}
        />
        <Kpi
          icon="calendar-check"
          label={t("Bookings", "الحجوزات")}
          value={number(stats.bookings)}
          note={count(stats.apartmentBookings, "apartment")}
        />
        <Kpi
          icon="building"
          label={t("Nights", "الليالي")}
          value={number(stats.nights)}
          note={t(
            `Average stay ${count(stats.averageStay, "night")}`,
            `متوسط الإقامة ${count(stats.averageStay, "night")}`,
          )}
        />
        <Kpi
          icon="star"
          label={t("Rating given", "متوسط تقييماته")}
          value={stats.averageRating ?? "–"}
          note={count(stats.reviews, "review")}
        />
      </KpiGrid>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-5">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <Stays guest={guest} />
          <Notes guest={guest} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <Card
            title={t("Account details", "بيانات الحساب")}
            action={
              <Button small icon="edit" onClick={() => setDialog("edit")}>
                {t("Edit", "تعديل")}
              </Button>
            }
          >
            <Row label={t("Email", "البريد الإلكتروني")}>
              <Ltr>{guest.email}</Ltr>
            </Row>
            <Row label={t("Phone", "الهاتف")}>
              {guest.phone ? <Ltr>{guest.phone}</Ltr> : "–"}
            </Row>
            <Row label={t("Nationality", "الجنسية")}>
              {guest.nationality || "–"}
            </Row>
            <Row label={t("Sign-in method", "طريقة الدخول")}>
              {t("Email code", "رمز عبر البريد")}
            </Row>
            <Row label={t("App language", "لغة التطبيق")}>
              {new Intl.DisplayNames([lang], { type: "language" }).of(
                guest.language,
              )}
            </Row>
            <Row label={t("ID document", "إثبات الهوية")}>
              <StatusBadge status={ID_STATUSES[guest.id.status]} />
            </Row>
            <Row label={t("Joined", "تاريخ التسجيل")}>
              {day(cairoDay(guest.createdAt))}
            </Row>
            {guest.lastSeenAt && (
              <Row label={t("Last seen", "آخر ظهور")}>
                {ago(guest.lastSeenAt)}
              </Row>
            )}
          </Card>
          <Card title={t("Saved apartments", "الشقق المحفوظة")}>
            {guest.favorites.map((apartment) => (
              <Row key={apartment._id} label={apartment.title}>
                {t(
                  `${money(apartment.price)} / night`,
                  `${money(apartment.price)} / الليلة`,
                )}
              </Row>
            ))}
            {!guest.favorites.length && (
              <p className="text-muted">
                {t("Nothing saved yet", "لا توجد شقق محفوظة")}
              </p>
            )}
          </Card>
          <Card title={t("Manage account", "إدارة الحساب")}>
            {can("content:edit") && (
              <ButtonLink
                to="/notifications"
                state={{ guests: [[guest._id, guest.fullName]] }}
                icon="bell"
              >
                {t("Send a notification", "إرسال إشعار")}
              </ButtonLink>
            )}
            {guest.phone && (
              <ButtonLink to={whatsappLink(guest.phone)} icon="whatsapp">
                {t("Message on WhatsApp", "مراسلة عبر واتساب")}
              </ButtonLink>
            )}
            <Button onClick={() => setDialog("block")}>
              {blocked
                ? t("Unblock account", "رفع الحظر عن الحساب")
                : t("Block account", "حظر الحساب")}
            </Button>
            {can("settings:manage") && (
              <Button variant="danger" onClick={() => setDialog("delete")}>
                {t("Delete account", "حذف الحساب")}
              </Button>
            )}
          </Card>
        </div>
      </div>
      {dialog === "edit" && (
        <EditDialog guest={guest} onClose={() => setDialog(null)} />
      )}
      {dialog === "delete" && (
        <DeleteDialog guest={guest} onClose={() => setDialog(null)} />
      )}
      {dialog === "block" && (
        <ConfirmDialog
          title={
            blocked
              ? t("Unblock account", "رفع الحظر عن الحساب")
              : t("Block account", "حظر الحساب")
          }
          text={
            blocked
              ? t(
                  "The guest can sign in and book again.",
                  "سيتمكن الضيف من الدخول والحجز مجددًا.",
                )
              : t(
                  "The guest is signed out on every device and can't sign in again until you unblock them. Current bookings stay.",
                  "يُسجَّل خروج الضيف من كل الأجهزة ولا يمكنه الدخول حتى ترفع الحظر. تبقى حجوزاته الحالية.",
                )
          }
          submit={blocked ? t("Unblock", "رفع الحظر") : t("Block", "حظر")}
          danger={!blocked}
          busy={block.isPending}
          onClose={() => setDialog(null)}
          onSubmit={() => block.mutate()}
        />
      )}
    </>
  );
};

const GuestProfile = () => {
  const { t } = useI18n();
  const { id } = useParams();
  const query = useGet<Guest>(`/guests/manage/${id}`);
  const guest = query.data;
  return (
    <Page
      title={guest ? guest.fullName || guest.email : t("Guest", "الضيف")}
      subtitle={
        guest &&
        (guest.status === "blocked" ? (
          <Badge tone="danger">{t("Blocked", "محظور")}</Badge>
        ) : (
          t("Guest account in the app", "حساب ضيف في التطبيق")
        ))
      }
      back="/guests"
    >
      <Load query={query}>
        {(data) => <Profile key={data._id} guest={data} />}
      </Load>
    </Page>
  );
};

export default GuestProfile;
