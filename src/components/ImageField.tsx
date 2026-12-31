import { imageUrl } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { Button } from "./Button";
import { UploadButton } from "./Upload";

export const ImageField = ({
  label,
  hint,
  imageId,
  fallback,
  onChange,
  dark = false,
  className = "h-36",
}: {
  label: string;
  hint?: string;
  imageId: string | null;
  // Shown while there is no photo of its own.
  fallback?: string;
  onChange: (imageId: string | null) => void;
  dark?: boolean;
  className?: string;
}) => {
  const { t } = useI18n();
  const src = imageId ? imageUrl(imageId) : fallback;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="font-medium">{label}</span>
      <div
        className={`flex items-center justify-center overflow-hidden rounded-md border border-line ${
          dark ? "bg-ink" : "bg-subtle"
        } ${className}`}
      >
        {src ? (
          <img
            src={src}
            alt=""
            className={`max-h-full max-w-full object-contain ${
              dark && !imageId ? "invert" : ""
            }`}
          />
        ) : (
          <span className="px-4 text-center text-caption text-muted">
            {t(
              "The app shows its own photo",
              "يعرض التطبيق الصورة المرفقة معه",
            )}
          </span>
        )}
      </div>
      {hint && <span className="text-caption text-muted">{hint}</span>}
      <div className="flex flex-wrap gap-2">
        <UploadButton
          className="h-9 border border-line-strong px-4 font-semibold"
          onUpload={([image]) => onChange(image.imageId)}
        >
          {t("Upload", "رفع صورة")}
        </UploadButton>
        {imageId && (
          <Button small onClick={() => onChange(null)}>
            {t("Restore original", "استعادة الأصلية")}
          </Button>
        )}
      </div>
    </div>
  );
};
