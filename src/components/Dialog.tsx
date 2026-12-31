import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "../lib/i18n";
import { Button, IconButton } from "./Button";

// The browser's own dialog keeps the focus inside and closes with Esc. It sits
// outside the page, because a form can't hold the dialog's own form.
export const Dialog = ({
  title,
  subtitle,
  onClose,
  onSubmit,
  submit,
  busy,
  disabled,
  danger = false,
  children,
  wide = false,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  onSubmit?: () => void;
  // The words on the main button.
  submit?: string;
  busy?: boolean;
  disabled?: boolean;
  danger?: boolean;
  children?: ReactNode;
  wide?: boolean;
}) => {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const save = (event: FormEvent) => {
    event.preventDefault();
    // React would also pass it to the page's form around this dialog.
    event.stopPropagation();
    onSubmit?.();
  };
  return createPortal(
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={`m-auto max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] overflow-y-auto rounded-lg bg-white p-0 text-ink backdrop:bg-ink/40 ${
        wide ? "max-w-[720px]" : "max-w-[480px]"
      }`}
    >
      <form onSubmit={save} className="flex flex-col gap-4 p-5 lg:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-title font-semibold">{title}</h2>
            {subtitle && <p className="text-muted">{subtitle}</p>}
          </div>
          <IconButton
            icon="close"
            label={t("Close", "إغلاق")}
            onClick={onClose}
          />
        </div>
        {children}
        {submit && (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button
              type="submit"
              variant={danger ? "danger" : "primary"}
              busy={busy}
              disabled={disabled}
              className="px-3!"
            >
              {submit}
            </Button>
            <Button onClick={onClose}>{t("Back", "رجوع")}</Button>
          </div>
        )}
      </form>
    </dialog>,
    document.body,
  );
};
