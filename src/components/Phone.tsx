import type { ReactNode } from "react";
import { useI18n } from "../lib/i18n";

// A phone's screen, for what guests will see.
export const Phone = ({
  children,
  className = "bg-white",
}: {
  children: ReactNode;
  className?: string;
}) => {
  const { t } = useI18n();
  return (
    <figure className="flex flex-col items-center gap-3">
      <div
        className={`flex min-h-[460px] w-full max-w-[280px] flex-col gap-3 overflow-hidden rounded-[32px] border-[6px] border-ink p-4 text-caption ${className}`}
      >
        {children}
      </div>
      <figcaption className="text-caption text-muted">
        {t("Phone preview", "المعاينة على الهاتف")}
      </figcaption>
    </figure>
  );
};
