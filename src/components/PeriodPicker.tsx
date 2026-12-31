import { today } from "../lib/format";
import { useI18n } from "../lib/i18n";
import { TextField } from "./fields";
import { Pills } from "./ui";

export const PERIOD = { period: "month", from: "", to: "" };
type Period = typeof PERIOD;

// Two dates are needed before a custom period can be read.
export const isReady = ({ period, from, to }: Period) =>
  period !== "custom" || Boolean(from && to && from <= to);
export const periodParams = ({ period, from, to }: Period) =>
  period === "custom" ? { period, from, to } : { period };

export const PeriodPicker = ({
  value,
  onChange,
}: {
  value: Period;
  onChange: (value: Partial<Period>) => void;
}) => {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Pills
        value={value.period}
        onChange={(period) =>
          onChange(
            period === "custom"
              ? { period, from: `${today().slice(0, 7)}-01`, to: today() }
              : { period, from: "", to: "" },
          )
        }
        options={[
          { value: "week", label: t("This week", "هذا الأسبوع") },
          { value: "month", label: t("This month", "هذا الشهر") },
          { value: "quarter", label: t("Last 3 months", "آخر 3 أشهر") },
          { value: "year", label: t("This year", "هذه السنة") },
          { value: "custom", label: t("Custom", "فترة مخصصة") },
        ]}
      />
      {value.period === "custom" && (
        <div className="grid grid-cols-2 gap-3 lg:max-w-sm">
          <TextField
            label={t("First day", "أول يوم")}
            type="date"
            value={value.from}
            max={value.to}
            onChange={(from) => onChange({ from })}
          />
          <TextField
            label={t("Last day", "آخر يوم")}
            type="date"
            value={value.to}
            min={value.from}
            onChange={(to) => onChange({ to })}
          />
        </div>
      )}
    </div>
  );
};
