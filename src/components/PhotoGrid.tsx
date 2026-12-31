import { useState, type ReactNode } from "react";
import { move, removeAt } from "../lib/list";
import { useI18n } from "../lib/i18n";
import { IconButton } from "./Button";
import { UploadButton } from "./Upload";

// Photos in the order the app shows them. The first one is the cover.
export const PhotoGrid = <T extends { imageId: string; url: string }>({
  photos,
  onChange,
  create,
  children,
}: {
  photos: T[];
  onChange: (photos: T[]) => void;
  create: (image: { imageId: string; url: string }) => T;
  // More fields under each photo.
  children?: (photo: T, index: number) => ReactNode;
}) => {
  const { t, number } = useI18n();
  const [dragged, setDragged] = useState<number | null>(null);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((photo, index) => (
          <figure
            key={photo.imageId}
            draggable
            onDragStart={() => setDragged(index)}
            onDragEnd={() => setDragged(null)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (dragged !== null) onChange(move(photos, dragged, index));
            }}
            className={`flex min-w-0 flex-col gap-2 ${dragged === index ? "opacity-40" : ""}`}
          >
            <img
              src={photo.url}
              alt=""
              loading="lazy"
              className="aspect-4/3 w-full cursor-grab rounded-sm bg-surface object-cover"
            />
            <figcaption className="flex items-center justify-between text-caption">
              <span className="truncate font-medium">
                {index
                  ? t(`Photo ${number(index + 1)}`, `صورة ${number(index + 1)}`)
                  : t("Cover photo", "صورة الغلاف")}
              </span>
              <span className="flex">
                <IconButton
                  icon="arrow-left"
                  label={t("Move earlier", "تقديم")}
                  className="size-7!"
                  disabled={!index}
                  onClick={() => onChange(move(photos, index, index - 1))}
                />
                <IconButton
                  icon="arrow-right"
                  label={t("Move later", "تأخير")}
                  className="size-7!"
                  disabled={index === photos.length - 1}
                  onClick={() => onChange(move(photos, index, index + 1))}
                />
                <IconButton
                  icon="trash"
                  label={t("Remove photo", "حذف الصورة")}
                  className="size-7!"
                  onClick={() => onChange(removeAt(photos, index))}
                />
              </span>
            </figcaption>
            {children?.(photo, index)}
          </figure>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-caption text-muted">
          {t(
            "Drag photos to reorder them. The first photo is the cover in the app.",
            "اسحب الصور لتغيير ترتيبها. الصورة الأولى هي الغلاف في التطبيق.",
          )}
        </p>
        <UploadButton
          multiple
          onUpload={(images) => onChange([...photos, ...images.map(create)])}
        >
          {t("Add photos", "إضافة صور")}
        </UploadButton>
      </div>
    </>
  );
};
