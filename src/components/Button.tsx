import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router";
import { Icon, type IconName } from "./Icon";

type Variant = "primary" | "secondary" | "danger" | "text";

const STYLES: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-ink/85 px-5",
  secondary: "border border-line-strong bg-white hover:bg-subtle px-5",
  danger: "border border-danger bg-white text-danger hover:bg-danger-soft px-5",
  text: "hover:text-muted px-1",
};

const style = (variant: Variant, small: boolean, className: string) =>
  `inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors disabled:opacity-45 ${
    small ? "h-9 text-body" : "h-[42px] text-action"
  } ${STYLES[variant]} ${className}`;

type Props = {
  variant?: Variant;
  icon?: IconName;
  small?: boolean;
  className?: string;
  children: ReactNode;
};

export const Button = ({
  variant = "secondary",
  icon,
  small = false,
  busy = false,
  className = "",
  children,
  disabled,
  type = "button",
  ...rest
}: Props & { busy?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type={type}
    disabled={disabled || busy}
    aria-busy={busy}
    className={style(variant, small, className)}
    {...rest}
  >
    {children}
    {icon && (
      <Icon name={icon} size={18} className={busy ? "animate-pulse" : ""} />
    )}
  </button>
);

export const ButtonLink = ({
  variant = "secondary",
  icon,
  small = false,
  className = "",
  children,
  to,
  state,
}: Props & { to: string; state?: unknown }) => {
  const content = (
    <>
      {children}
      {icon && <Icon name={icon} size={18} />}
    </>
  );
  return to.startsWith("http") ? (
    <a
      href={to}
      target="_blank"
      rel="noreferrer"
      className={style(variant, small, className)}
    >
      {content}
    </a>
  ) : (
    <Link to={to} state={state} className={style(variant, small, className)}>
      {content}
    </Link>
  );
};

export const IconButton = ({
  icon,
  label,
  className = "",
  ...rest
}: {
  icon: IconName;
  label: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-icon transition-colors hover:bg-surface hover:text-ink disabled:opacity-40 ${className}`}
    {...rest}
  >
    <Icon name={icon} />
  </button>
);
