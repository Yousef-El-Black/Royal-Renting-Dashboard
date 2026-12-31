import { useState } from "react";
import { Dialog } from "../../components/Dialog";
import { TextField, ToggleRow } from "../../components/fields";
import { Avatar, Empty, Load, Ltr, Row } from "../../components/ui";
import { api } from "../../lib/api";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import type { CarBooking, Rules, TripDriver } from "../../lib/types";

const Form = ({
  booking,
  drivers,
  onClose,
}: {
  booking: CarBooking;
  drivers: TripDriver[];
  onClose: () => void;
}) => {
  const { t, moment, count } = useI18n();
  const { data: rules } = useGet<Rules>("/booking-rules");
  const [driverId, setDriverId] = useState(booking.driver?._id ?? "");
  const [plate, setPlate] = useState(booking.plate);
  const [automatic, setAutomatic] = useState(booking.sendDetailsAutomatically);
  const save = useSave(
    () =>
      api.put(`/car-bookings/manage/${booking._id}/driver`, {
        driverId,
        plate: plate || undefined,
        sendDetailsAutomatically: automatic,
      }),
    { done: t("Driver assigned", "تم تعيين السائق"), onDone: onClose },
  );
  const status = (driver: TripDriver) =>
    ({
      assigned: t("Assigned now", "معيَّن حاليًا"),
      busy: t("Has another trip at this time", "لديه رحلة أخرى في هذا الموعد"),
      licence_expires: t(
        "Licence ends before the trip does",
        "رخصته تنتهي قبل نهاية الرحلة",
      ),
      available: driver.rating
        ? t(`Rated ${driver.rating}`, `تقييم ${driver.rating}`)
        : t("Available", "متاح"),
    })[driver.status];
  return (
    <Dialog
      title={t("Assign driver", "تعيين سائق")}
      subtitle={
        <>
          {booking.guestName} · <Ltr>{booking.number}</Ltr>
        </>
      }
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Assign driver", "تعيين السائق")}
      disabled={!driverId}
      busy={save.isPending}
    >
      <Row label={t("Pickup", "الاستلام")}>{moment(booking.pickUpAt)}</Row>
      <div role="radiogroup" className="flex flex-col gap-2">
        {drivers.map((driver) => (
          <label
            key={driver._id}
            className="flex cursor-pointer items-center gap-3 rounded-md border border-line p-3 has-checked:border-ink has-disabled:cursor-not-allowed has-disabled:opacity-50"
          >
            <input
              type="radio"
              name="driver"
              value={driver._id}
              checked={driverId === driver._id}
              disabled={["busy", "licence_expires"].includes(driver.status)}
              onChange={() => setDriverId(driver._id)}
              className="size-4 accent-ink"
            />
            <Avatar name={driver.name} size={36} />
            <span className="min-w-0">
              <span className="block font-medium">{driver.name}</span>
              <span className="block text-caption text-muted">
                {status(driver)}
              </span>
            </span>
          </label>
        ))}
        {!drivers.length && (
          <Empty>
            {t(
              "Add drivers from the Cars page first",
              "أضف السائقين من صفحة السيارات أولًا",
            )}
          </Empty>
        )}
      </div>
      <TextField
        label={t("Car plate", "لوحة السيارة")}
        value={plate}
        onChange={setPlate}
        maxLength={20}
      />
      <ToggleRow
        label={t("Send details to the guest", "إرسال البيانات إلى الضيف")}
        note={
          rules &&
          t(
            `${count(rules.driverDetailsHours, "hour")} before pickup`,
            `قبل الاستلام بـ ${count(rules.driverDetailsHours, "hour")}`,
          )
        }
        checked={automatic}
        onChange={setAutomatic}
      />
    </Dialog>
  );
};

export const DriverDialog = ({
  booking,
  onClose,
}: {
  booking: CarBooking;
  onClose: () => void;
}) => {
  const query = useGet<TripDriver[]>(
    `/car-bookings/manage/${booking._id}/drivers`,
  );
  const { t } = useI18n();
  return query.data ? (
    <Form {...{ booking, onClose }} drivers={query.data} />
  ) : (
    <Dialog title={t("Assign driver", "تعيين سائق")} onClose={onClose}>
      <Load query={query}>{() => null}</Load>
    </Dialog>
  );
};
