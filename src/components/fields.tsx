import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { useGet } from "../lib/data";
import { useI18n, type Words } from "../lib/i18n";
import type { Language, LocalText } from "../lib/types";
import { Icon } from "./Icon";

const BOX =
  "w-full min-w-0 rounded-md border bg-white px-3.5 text-body outline-none transition-colors focus:border-ink disabled:bg-subtle disabled:text-muted";
const border = (error?: string) =>
  error ? "border-danger" : "border-line-strong";

type Common = {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  className?: string;
};

const Frame = ({
  id,
  label,
  error,
  hint,
  className = "",
  children,
}: Common & { id: string; children: ReactNode }) => (
  <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
    <label htmlFor={id} className="font-medium">
      {label}
    </label>
    {children}
    {error ? (
      <span className="text-caption text-danger">{error}</span>
    ) : (
      hint && <span className="text-caption text-muted">{hint}</span>
    )}
  </div>
);

export const TextField = ({
  label,
  error,
  hint,
  className,
  onChange,
  ...input
}: Common & { onChange: (value: string) => void } & Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "onChange" | "className"
  >) => {
  const id = useId();
  return (
    <Frame {...{ id, label, error, hint, className }}>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)}
        className={`h-11 ${BOX} ${border(error)}`}
        {...input}
      />
    </Frame>
  );
};

// An empty box is null, never zero.
export const NumberField = ({
  value,
  onChange,
  ...rest
}: Common & {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number | "any";
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) => (
  <TextField
    type="number"
    inputMode="decimal"
    dir="ltr"
    value={value ?? ""}
    onChange={(text) => onChange(text === "" ? null : Number(text))}
    {...rest}
  />
);

export const TextAreaField = ({
  label,
  error,
  hint,
  className,
  value,
  onChange,
  rows = 4,
  ...rest
}: Common & {
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  dir?: string;
  required?: boolean;
  placeholder?: string;
}) => {
  const id = useId();
  return (
    <Frame {...{ id, label, error, hint, className }}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)}
        className={`py-2.5 ${BOX} ${border(error)}`}
        {...rest}
      />
    </Frame>
  );
};

export const SelectField = <T extends string>({
  label,
  error,
  hint,
  className,
  value,
  onChange,
  options,
  placeholder,
  ...rest
}: Common & {
  value: T | "";
  onChange: (value: T) => void;
  options: { value: T; label: string; disabled?: boolean }[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}) => {
  const id = useId();
  return (
    <Frame {...{ id, label, error, hint, className }}>
      <span className="relative block">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
          className={`h-11 appearance-none truncate pe-10! ${BOX} ${border(error)}`}
          {...rest}
        >
          {placeholder !== undefined && (
            <option value="" disabled={rest.required}>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
        <Icon
          name="chevron-down"
          size={18}
          className="pointer-events-none absolute end-3 top-3 text-icon"
        />
      </span>
    </Frame>
  );
};

export const Toggle = ({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  // Read by screen readers.
  label: string;
  disabled?: boolean;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-45 ${
      checked ? "bg-ink" : "bg-line-strong"
    }`}
  >
    <span
      className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${
        checked ? "start-[22px]" : "start-0.5"
      }`}
    />
  </button>
);

export const ToggleRow = ({
  label,
  note,
  ...toggle
}: {
  label: string;
  note?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) => (
  <div className="flex items-center justify-between gap-4">
    <div className="min-w-0">
      <div className="font-medium">{label}</div>
      {note && <div className="text-caption text-muted">{note}</div>}
    </div>
    <Toggle label={label} {...toggle} />
  </div>
);

export const Checkbox = ({
  checked,
  onChange,
  label,
  hideLabel = false,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hideLabel?: boolean;
  disabled?: boolean;
}) => (
  <label className="inline-flex cursor-pointer items-center gap-2.5">
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={hideLabel ? label : undefined}
      onChange={(event) => onChange(event.target.checked)}
      className="peer sr-only"
    />
    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] border border-line-strong bg-white text-transparent peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:opacity-45">
      <Icon name="check" size={14} />
    </span>
    {!hideLabel && <span>{label}</span>}
  </label>
);

const NAMES: Record<string, Words> = {
  ar: { en: "Arabic", ar: "العربية" },
  en: { en: "English", ar: "الإنجليزية" },
};

// The languages the app is offered in. Arabic and English are always written.
export const useLanguages = () => {
  const { lang } = useI18n();
  const { data } = useGet<Language[]>("/languages");
  const extra = (data ?? []).filter(({ code }) => !(code in NAMES));
  return [
    { code: "ar", name: NAMES.ar[lang], direction: "rtl" },
    { code: "en", name: NAMES.en[lang], direction: "ltr" },
    ...extra.map((item) => ({
      code: item.code,
      name: lang === "ar" ? item.name : item.englishName,
      direction: item.direction as string,
    })),
  ];
};

export const emptyText = (): LocalText => ({ ar: "", en: "" });

// One box for each language of the app: "Name in Arabic", "Name in English".
export const LocalFields = ({
  label,
  value,
  onChange,
  rows,
  required,
  hint,
  error,
}: {
  label: Words;
  value: LocalText;
  onChange: (value: LocalText) => void;
  rows?: number;
  required?: boolean;
  hint?: ReactNode;
  error?: (language: string) => string | undefined;
}) => {
  const { t } = useI18n();
  return useLanguages().map(({ code, name, direction }) => {
    const field = {
      label: t(`${label.en} in ${name}`, `${label.ar} ب${name}`),
      value: value[code] ?? "",
      onChange: (text: string) => onChange({ ...value, [code]: text }),
      dir: direction,
      required: required && (code === "ar" || code === "en"),
      hint,
      error: error?.(code),
    };
    return rows ? (
      <TextAreaField key={code} rows={rows} {...field} />
    ) : (
      <TextField key={code} {...field} />
    );
  });
};
