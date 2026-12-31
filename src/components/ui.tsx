import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ApiError } from "../lib/api";
import { useI18n, type Words } from "../lib/i18n";
import type { Tone } from "../lib/labels";
import { Button, IconButton } from "./Button";
import { Icon, type IconName } from "./Icon";

const TONES: Record<Tone, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-surface text-muted",
};

export const Badge = ({
  tone = "neutral",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-1 text-caption leading-4 whitespace-nowrap ${TONES[tone]}`}
  >
    {children}
  </span>
);

export const StatusBadge = ({ status }: { status: Words & { tone: Tone } }) => {
  const { label } = useI18n();
  return <Badge tone={status.tone}>{label(status)}</Badge>;
};

// Booking numbers, phones and emails keep their order in Arabic.
export const Ltr = ({ children }: { children: ReactNode }) => (
  <bdi dir="ltr">{children}</bdi>
);

export const Card = ({
  title,
  note,
  action,
  children,
  className = "",
}: {
  title?: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) => (
  <section
    className={`flex min-w-0 flex-col gap-4 rounded-lg border border-line bg-white p-4 lg:p-6 ${className}`}
  >
    {(title || action) && (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-title font-semibold">{title}</h2>
          {note && <p className="text-caption text-muted">{note}</p>}
        </div>
        {action}
      </div>
    )}
    {children}
  </section>
);

export const Kpi = ({
  icon,
  label,
  value,
  note,
}: {
  icon: IconName;
  label: string;
  value: ReactNode;
  note?: ReactNode;
}) => (
  <div className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-line bg-white p-4 lg:p-5">
    <div className="flex items-start justify-between gap-2 text-muted">
      <span className="text-body">{label}</span>
      <Icon name={icon} size={22} className="text-icon" />
    </div>
    <strong className="text-title font-semibold lg:text-price">{value}</strong>
    {note && (
      <span className="text-caption text-muted max-lg:hidden">{note}</span>
    )}
  </div>
);

export const KpiGrid = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
    {children}
  </div>
);

// "Label ........ value"
export const Row = ({
  label,
  note,
  children,
  strong = false,
}: {
  label: ReactNode;
  note?: ReactNode;
  children?: ReactNode;
  strong?: boolean;
}) => (
  <div className="flex items-center justify-between gap-4">
    <div className="min-w-0">
      <div
        className={
          strong ? "font-semibold" : note ? "font-medium" : "text-muted"
        }
      >
        {label}
      </div>
      {note && <div className="text-caption text-muted">{note}</div>}
    </div>
    <div
      className={`min-w-0 text-end break-words ${strong ? "font-semibold" : "font-medium"}`}
    >
      {children}
    </div>
  </div>
);

export const Divider = () => <hr className="border-line" />;

export const Notice = ({
  icon,
  tone = "neutral",
  title,
  children,
  action,
}: {
  icon?: IconName;
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) => (
  <div
    className={`flex flex-wrap items-center gap-3 rounded-md px-4 py-3 ${TONES[tone]} ${
      tone === "success" ? "" : "text-ink!"
    }`}
  >
    {icon && <Icon name={icon} />}
    <div className="min-w-48 flex-1">
      {title && <div className="font-semibold">{title}</div>}
      {children && <div>{children}</div>}
    </div>
    {action}
  </div>
);

export const Pills = <T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
}) => (
  <div className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto max-lg:-mx-4 max-lg:px-4">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={`h-10 shrink-0 rounded-full border px-4 font-medium whitespace-nowrap transition-colors ${
          option.value === value
            ? "border-ink bg-ink text-white"
            : "border-line-strong bg-white hover:bg-subtle"
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

// Pills on one side and buttons on the other.
export const Toolbar = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
    {children}
  </div>
);
export const Actions = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-3 max-lg:*:flex-1">
    {children}
  </div>
);

export const Avatar = ({
  name,
  size = 40,
}: {
  name: string;
  size?: number;
}) => (
  <span
    aria-hidden="true"
    style={{ width: size, height: size }}
    className="inline-flex shrink-0 items-center justify-center rounded-full bg-ink text-body font-semibold text-white"
  >
    {name
      .replace(/^(Dr\.?|د\.)\s*/i, "")
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => [...part][0])
      .join("")
      .toUpperCase()}
  </span>
);

export const Thumb = ({
  src,
  className = "size-10",
}: {
  src?: string | null;
  className?: string;
}) =>
  src ? (
    <img
      src={src}
      alt=""
      loading="lazy"
      className={`shrink-0 rounded-sm bg-surface object-cover ${className}`}
    />
  ) : (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-sm bg-surface text-icon ${className}`}
    >
      <Icon name="image" />
    </span>
  );

export const Stars = ({ rating }: { rating: number }) => (
  <span
    className="inline-flex text-gold"
    role="img"
    aria-label={`${rating} / 5`}
  >
    {[1, 2, 3, 4, 5].map((star) => (
      <Icon
        key={star}
        name="star"
        size={16}
        className={star <= rating ? "fill-current" : "text-line-strong"}
      />
    ))}
  </span>
);

export const Bar = ({
  percent,
  tone = "ink",
}: {
  percent: number;
  tone?: "ink" | "gold";
}) => (
  <span className="block h-2 w-full overflow-hidden rounded-full bg-surface">
    <span
      className={`block h-full rounded-full ${tone === "gold" ? "bg-gold" : "bg-ink"}`}
      style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
    />
  </span>
);

export const Loading = () => {
  const { t } = useI18n();
  return (
    <div
      role="status"
      className="flex flex-col gap-3"
      aria-label={t("Loading", "جارٍ التحميل")}
    >
      {[100, 85, 92, 70].map((width) => (
        <span
          key={width}
          style={{ width: `${width}%` }}
          className="h-10 animate-pulse rounded-md bg-surface"
        />
      ))}
    </div>
  );
};

export const Failed = ({
  error,
  retry,
}: {
  error: ApiError;
  retry?: () => void;
}) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <p className="text-muted">{error.message}</p>
      {retry && (
        <Button icon="refresh" onClick={retry}>
          {t("Try again", "حاول مرة أخرى")}
        </Button>
      )}
    </div>
  );
};

export const Empty = ({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) => (
  <div className="flex flex-col items-center gap-4 px-4 py-12 text-center text-muted">
    <p>{children}</p>
    {action}
  </div>
);

// Shows what was read, or that it is loading or failed.
export const Load = <T,>({
  query,
  children,
}: {
  query: UseQueryResult<T, ApiError>;
  children: (data: T) => ReactNode;
}) => {
  if (query.data !== undefined) {
    return (
      <div
        className={`contents ${query.isPlaceholderData ? "*:opacity-60" : ""}`}
        aria-busy={query.isPlaceholderData}
      >
        {children(query.data)}
      </div>
    );
  }
  return query.error ? (
    <Failed error={query.error} retry={() => void query.refetch()} />
  ) : (
    <Loading />
  );
};

export const Pagination = ({
  page,
  pages,
  total,
  shown,
  size,
  onChange,
}: {
  page: number;
  pages: number;
  total: number;
  shown: number;
  size: number;
  onChange: (page: number) => void;
}) => {
  const { t, number } = useI18n();
  const first = (page - 1) * size + 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-muted">
      <span>
        {t(
          `Showing ${number(first)} – ${number(first + shown - 1)} of ${number(total)}`,
          `عرض ${number(first)} – ${number(first + shown - 1)} من ${number(total)}`,
        )}
      </span>
      {pages > 1 && (
        <div className="flex gap-2 text-ink">
          <Button small disabled={page <= 1} onClick={() => onChange(page - 1)}>
            {t("Previous", "السابق")}
          </Button>
          <Button
            small
            disabled={page >= pages}
            onClick={() => onChange(page + 1)}
          >
            {t("Next", "التالي")}
          </Button>
        </div>
      )}
    </div>
  );
};

// Up and down arrows, which also work on phones and with a keyboard.
export const MoveButtons = ({
  index,
  count,
  onMove,
}: {
  index: number;
  count: number;
  onMove: (to: number) => void;
}) => {
  const { t } = useI18n();
  return (
    <span className="flex shrink-0">
      <IconButton
        icon="chevron-down"
        label={t("Move up", "تحريك لأعلى")}
        className="[&>svg]:rotate-180"
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
      />
      <IconButton
        icon="chevron-down"
        label={t("Move down", "تحريك لأسفل")}
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
      />
    </span>
  );
};
