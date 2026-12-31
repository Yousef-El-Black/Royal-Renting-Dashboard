import { useState } from "react";
import { useI18n } from "../lib/i18n";
import { Dialog } from "./Dialog";
import { TextAreaField } from "./fields";

// Refusing something always says why, in words the guest reads.
export const ReasonDialog = ({
  title,
  submit,
  busy,
  onClose,
  onSubmit,
}: {
  title: string;
  submit: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) => {
  const { t } = useI18n();
  const [reason, setReason] = useState("");
  return (
    <Dialog
      {...{ title, submit, busy, onClose }}
      onSubmit={() => onSubmit(reason)}
      danger
    >
      <TextAreaField
        label={t("Reason shown to the guest", "السبب الذي يظهر للضيف")}
        rows={3}
        value={reason}
        onChange={setReason}
        required
      />
    </Dialog>
  );
};

export const ConfirmDialog = ({
  title,
  text,
  submit,
  busy,
  danger = true,
  onClose,
  onSubmit,
}: {
  title: string;
  text: string;
  submit: string;
  busy: boolean;
  danger?: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) => (
  <Dialog {...{ title, submit, busy, danger, onClose, onSubmit }}>
    <p className="text-muted">{text}</p>
  </Dialog>
);
