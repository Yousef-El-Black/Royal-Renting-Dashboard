import { useId, useState, type ReactNode } from "react";
import { api, type ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useI18n } from "../lib/i18n";
import { Icon } from "./Icon";
import { useToast } from "./Toast";

type Uploaded = { imageId: string; url: string };

// A button that picks photos from the device and uploads them.
export const UploadButton = ({
  onUpload,
  multiple = false,
  className = "h-[42px] border border-line-strong px-5 font-semibold text-action",
  children,
}: {
  onUpload: (images: Uploaded[]) => void;
  multiple?: boolean;
  className?: string;
  children: ReactNode;
}) => {
  const { t } = useI18n();
  const { can } = useAuth();
  const toast = useToast();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const upload = async (files: File[]) => {
    setBusy(true);
    const results = await Promise.allSettled(files.map(api.upload));
    setBusy(false);
    const done = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    );
    const failed = results.find((result) => result.status === "rejected");
    if (failed) toast((failed.reason as ApiError).message, "error");
    if (done.length) onUpload(done);
  };
  // The server takes photos only from those who edit the app's content.
  if (!can("content:edit")) {
    return (
      <p className="text-caption text-muted">
        {t(
          "Adding photos needs the “Edit app screens and notifications” permission.",
          "إضافة الصور تحتاج إلى صلاحية «تعديل شاشات التطبيق والإشعارات».",
        )}
      </p>
    );
  }
  return (
    <label
      htmlFor={id}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-white transition-colors hover:bg-subtle has-focus-visible:outline-2 has-disabled:opacity-50 ${className}`}
    >
      <Icon name="upload" size={18} />
      {busy ? t("Uploading", "جارٍ الرفع") : children}
      <input
        id={id}
        type="file"
        accept="image/*"
        multiple={multiple}
        disabled={busy}
        className="sr-only"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length) void upload(files);
        }}
      />
    </label>
  );
};
