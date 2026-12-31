import { useState } from "react";
import { Button, IconButton } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import {
  Checkbox,
  NumberField,
  SelectField,
  TextField,
  ToggleRow,
} from "../../components/fields";
import { CardLines, Table } from "../../components/Table";
import { ConfirmDialog } from "../../components/ReasonDialog";
import {
  Actions,
  Badge,
  Card,
  Divider,
  Empty,
  Load,
  Ltr,
  Pills,
  Row,
  Thumb,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { addDays } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { CAR_BLOCK_REASONS } from "../../lib/labels";
import { useOptions } from "../../lib/options";
import type { Car, CarBlock, Driver } from "../../lib/types";
import { CarDialog } from "./CarDialog";

const BlocksDialog = ({ car, onClose }: { car: Car; onClose: () => void }) => {
  const { t, pick, range, label } = useI18n();
  const path = `/cars/${car._id}/blocks`;
  const query = useGet<CarBlock[]>(path);
  const [form, setForm] = useState({
    from: "",
    to: "",
    reason: "maintenance" as CarBlock["reason"],
    note: "",
  });
  const set = (next: Partial<typeof form>) => setForm({ ...form, ...next });
  const add = useSave(() => api.post(path, form), {
    done: t("Dates blocked", "تم إغلاق التواريخ"),
    onDone: () => set({ from: "", to: "", note: "" }),
  });
  const remove = useSave((id: string) => api.delete(`${path}/${id}`), {
    done: t("The dates are free again", "التواريخ متاحة مجددًا"),
  });
  return (
    <Dialog
      title={t("Block dates", "إغلاق تواريخ")}
      subtitle={pick(car.name)}
      onClose={onClose}
      onSubmit={() => add.mutate()}
      submit={t("Block dates", "إغلاق التواريخ")}
      busy={add.isPending}
    >
      <Load query={query}>
        {(blocks) =>
          blocks.map((block) => (
            <Row
              key={block._id}
              label={range(block.from, block.to)}
              note={
                label(CAR_BLOCK_REASONS[block.reason]) +
                (block.note && ` · ${block.note}`)
              }
            >
              <IconButton
                icon="trash"
                label={t("Open the dates", "فتح التواريخ")}
                disabled={remove.isPending}
                onClick={() => remove.mutate(block._id)}
              />
            </Row>
          ))
        }
      </Load>
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label={t("From", "من")}
          type="date"
          value={form.from}
          onChange={(from) =>
            set({
              from,
              ...(from && form.to <= from && { to: addDays(from, 1) }),
            })
          }
          required
        />
        <TextField
          label={t("Free again on", "متاحة مجددًا في")}
          type="date"
          min={form.from && addDays(form.from, 1)}
          value={form.to}
          onChange={(to) => set({ to })}
          required
        />
      </div>
      <SelectField
        label={t("Reason", "السبب")}
        value={form.reason}
        onChange={(reason) => set({ reason })}
        options={useOptions<CarBlock["reason"]>(CAR_BLOCK_REASONS)}
      />
      <TextField
        label={t("Note (optional)", "ملاحظة (اختياري)")}
        value={form.note}
        onChange={(note) => set({ note })}
      />
    </Dialog>
  );
};

const CarCard = ({
  car,
  type,
  onEdit,
}: {
  car: Car;
  type: string;
  onEdit: () => void;
}) => {
  const { t, pick, money, count, number } = useI18n();
  const { can } = useAuth();
  const [blocking, setBlocking] = useState(false);
  const save = useSave(
    (visible: boolean) => api.put(`/cars/${car._id}`, { visible }),
    { done: t("Saved", "تم الحفظ") },
  );
  const price = (value?: number | null) =>
    value ? money(value) : t("Unavailable", "غير متاح");
  return (
    <Card>
      <Thumb src={car.photos[0]?.url} className="aspect-video w-full" />
      <div>
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-action font-semibold">
            {pick(car.name)} {car.modelYear}
          </h2>
          {car.withGuestNow && (
            <Badge tone="info">{t("With a guest", "مع ضيف")}</Badge>
          )}
        </div>
        <p className="text-muted">
          {[
            type,
            count(car.seats, "seat"),
            car.gearbox === "automatic"
              ? t("Automatic", "أوتوماتيك")
              : t("Manual", "عادي"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <Row label={t("With driver / day", "السعر مع سائق / اليوم")}>
        {price(car.priceWithDriver)}
      </Row>
      <Row label={t("Self-drive / day", "السعر بدون سائق / اليوم")}>
        {price(car.priceSelfDrive)}
      </Row>
      <Row label={t("Bookings this month", "حجوزات هذا الشهر")}>
        {number(car.bookingsThisMonth)}
      </Row>
      <Divider />
      <ToggleRow
        label={t("Live in the app", "ظاهرة في التطبيق")}
        checked={car.visible}
        disabled={!can("listings:edit") || save.isPending}
        onChange={(visible) => save.mutate(visible)}
      />
      <Actions>
        {can("listings:edit") && (
          <Button small icon="edit" onClick={onEdit}>
            {t("Edit", "تعديل")}
          </Button>
        )}
        <Button small icon="calendar" onClick={() => setBlocking(true)}>
          {t("Block dates", "إغلاق تواريخ")}
        </Button>
      </Actions>
      {blocking && (
        <BlocksDialog car={car} onClose={() => setBlocking(false)} />
      )}
    </Card>
  );
};

const DriverForm = ({
  driver,
  onClose,
}: {
  driver?: Driver;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    name: driver?.name ?? "",
    phone: driver?.phone ?? "",
    licenceValidUntil: driver?.licenceValidUntil ?? "",
    rating: driver?.rating ?? null,
    active: driver?.active ?? true,
  });
  const set = (next: Partial<typeof form>) => setForm({ ...form, ...next });
  const save = useSave(
    () =>
      driver
        ? api.put(`/drivers/${driver._id}`, form)
        : api.post("/drivers", form),
    { done: t("Saved", "تم الحفظ"), onDone: onClose },
  );
  const remove = useSave(() => api.delete(`/drivers/${driver?._id}`), {
    done: t("Driver deleted", "تم حذف السائق"),
    onDone: onClose,
  });
  if (deleting) {
    return (
      <ConfirmDialog
        title={t("Delete driver", "حذف السائق")}
        text={t(
          "A driver who has trips can't be deleted. Make them inactive instead.",
          "السائق الذي لديه رحلات لا يُحذف، ويمكن إيقافه بدلًا من ذلك.",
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
        driver
          ? t("Edit driver", "تعديل السائق")
          : t("Add driver", "إضافة سائق")
      }
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save", "حفظ")}
      busy={save.isPending}
    >
      <TextField
        label={t("Name", "الاسم")}
        value={form.name}
        onChange={(name) => set({ name })}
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
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label={t("Licence valid until", "الرخصة سارية حتى")}
          type="date"
          value={form.licenceValidUntil}
          onChange={(licenceValidUntil) => set({ licenceValidUntil })}
          required
        />
        <NumberField
          label={t("Rating out of 5", "التقييم من 5")}
          min={0}
          max={5}
          step={0.1}
          value={form.rating}
          onChange={(rating) => set({ rating })}
        />
      </div>
      <Checkbox
        checked={form.active}
        onChange={(active) => set({ active })}
        label={t("Can be assigned to trips", "يمكن تعيينه في الرحلات")}
      />
      {driver && (
        <Button
          variant="text"
          small
          onClick={() => setDeleting(true)}
          className="self-start text-danger"
        >
          {t("Delete driver", "حذف السائق")}
        </Button>
      )}
    </Dialog>
  );
};

const Drivers = () => {
  const { t, number, day } = useI18n();
  const query = useGet<Driver[]>("/drivers");
  const [open, setOpen] = useState<Driver | "new" | null>(null);
  const status = (driver: Driver) => (
    <Badge
      tone={
        { on_trip: "info", available: "success", inactive: "neutral" }[
          driver.status
        ] as "info"
      }
    >
      {
        {
          on_trip: t("On a trip", "في رحلة"),
          available: t("Available", "متاح"),
          inactive: t("Inactive", "موقوف"),
        }[driver.status]
      }
    </Badge>
  );
  const edit = (driver: Driver) => (
    <IconButton
      icon="edit"
      label={t(`Edit ${driver.name}`, `تعديل ${driver.name}`)}
      onClick={() => setOpen(driver)}
    />
  );
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-title font-semibold">{t("Drivers", "السائقون")}</h2>
        <Button small icon="plus" onClick={() => setOpen("new")}>
          {t("Add driver", "إضافة سائق")}
        </Button>
      </div>
      <Load query={query}>
        {(drivers) => (
          <Table
            rows={drivers}
            id={(row) => row._id}
            columns={[
              {
                title: t("Driver", "السائق"),
                width: "1.4fr",
                cell: (row) => <span className="font-medium">{row.name}</span>,
              },
              {
                title: t("Phone", "الهاتف"),
                width: "1fr",
                cell: (row) => <Ltr>{row.phone}</Ltr>,
              },
              {
                title: t("Trips this month", "رحلات الشهر"),
                width: "120px",
                cell: (row) => number(row.tripsThisMonth),
              },
              {
                title: t("Rating", "التقييم"),
                width: "80px",
                cell: (row) => row.rating ?? "–",
              },
              {
                title: t("Licence valid until", "الرخصة سارية حتى"),
                width: "150px",
                cell: (row) => day(row.licenceValidUntil),
              },
              { title: t("Status", "الحالة"), width: "110px", cell: status },
              { width: "40px", cell: edit },
            ]}
            card={(row) => (
              <CardLines
                title={row.name}
                badge={status(row)}
                line={<Ltr>{row.phone}</Ltr>}
                start={t(
                  `Licence until ${day(row.licenceValidUntil)}`,
                  `الرخصة حتى ${day(row.licenceValidUntil)}`,
                )}
                end={edit(row)}
              />
            )}
            empty={<Empty>{t("No drivers yet", "لا يوجد سائقون بعد")}</Empty>}
          />
        )}
      </Load>
      {open && (
        <DriverForm
          driver={open === "new" ? undefined : open}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
};

const Cars = () => {
  const { t } = useI18n();
  const { can } = useAuth();
  const [type, setType] = useState("");
  const [open, setOpen] = useState<Car | "new" | null>(null);
  const query = useGet<Car[]>("/cars/manage");
  const { data: types = [] } =
    useGet<{ _id: string; name: string }[]>("/car-types");
  return (
    <Page
      title={t("Cars", "السيارات")}
      subtitle={t(
        "Luxury fleet and drivers",
        "أسطول السيارات الفاخرة والسائقون",
      )}
    >
      <Toolbar>
        <Pills
          value={type}
          onChange={setType}
          options={[
            { value: "", label: t("All", "الكل") },
            ...types.map(({ _id, name }) => ({ value: _id, label: name })),
          ]}
        />
        {can("listings:edit") && (
          <Button variant="primary" icon="plus" onClick={() => setOpen("new")}>
            {t("Add car", "إضافة سيارة")}
          </Button>
        )}
      </Toolbar>
      <Load query={query}>
        {(cars) => {
          const shown = cars.filter((car) => !type || car.typeId === type);
          return shown.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {shown.map((car) => (
                <CarCard
                  key={car._id}
                  car={car}
                  type={types.find(({ _id }) => _id === car.typeId)?.name ?? ""}
                  onEdit={() => setOpen(car)}
                />
              ))}
            </div>
          ) : (
            <Card>
              <Empty>{t("No cars here", "لا توجد سيارات هنا")}</Empty>
            </Card>
          );
        }}
      </Load>
      <Drivers />
      {open && (
        <CarDialog
          car={open === "new" ? undefined : open}
          onClose={() => setOpen(null)}
        />
      )}
    </Page>
  );
};

export default Cars;
