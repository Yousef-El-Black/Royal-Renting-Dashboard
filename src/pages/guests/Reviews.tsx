import { useState } from "react";
import { Button } from "../../components/Button";
import { TextAreaField, Toggle } from "../../components/fields";
import {
  Actions,
  Badge,
  Bar,
  Card,
  Empty,
  Load,
  Pagination,
  Pills,
  Row,
  Stars,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { cairoDay } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { LIKED } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import type { Page as List, Review, Rules } from "../../lib/types";

type Answer = List<"reviews", Review> & {
  pending: number;
  summary: {
    average: number;
    count: number;
    stars: { stars: number; count: number }[];
    liked: { name: string; count: number }[];
  };
  topRated: { _id: string; title: string; average: number; count: number }[];
};

const AutoPublish = () => {
  const { t } = useI18n();
  const { can } = useAuth();
  const { data } = useGet<Rules>("/booking-rules");
  const save = useSave(
    (on: boolean) => api.put("/booking-rules", { autoPublishReviews: on }),
    { done: t("Saved", "تم الحفظ") },
  );
  if (!data) return null;
  const label = t(
    "Auto-publish reviews of 4 stars and up",
    "نشر تقييمات 4 نجوم فأكثر تلقائيًا",
  );
  return (
    <div className="flex items-center gap-3">
      <span>{label}</span>
      <Toggle
        label={label}
        checked={data.autoPublishReviews}
        disabled={!can("settings:manage") || save.isPending}
        onChange={(on) => save.mutate(on)}
      />
    </div>
  );
};

const ReviewCard = ({ review }: { review: Review }) => {
  const { t, pick, day, label } = useI18n();
  const [writing, setWriting] = useState(false);
  const [reply, setReply] = useState(review.reply);
  const save = useSave(
    (change: { status?: "published" | "hidden"; reply?: string }) =>
      api.patch(`/reviews/manage/${review._id}`, change),
    { done: t("Saved", "تم الحفظ"), onDone: () => setWriting(false) },
  );
  const pending = review.status === "pending";
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{review.guestName}</h2>
          <p className="text-caption text-muted">
            {pick(review.apartmentTitle)} · {day(cairoDay(review.createdAt))}
          </p>
        </div>
        <Stars rating={review.rating} />
      </div>
      {review.text && <p className="whitespace-pre-line">{review.text}</p>}
      {review.liked.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {review.liked.map((name) => (
            <Badge key={name}>{label(LIKED[name]) || name}</Badge>
          ))}
        </div>
      )}
      {review.photos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {review.photos.map((photo) => (
            <a key={photo} href={photo} target="_blank" rel="noreferrer">
              <img
                src={photo}
                alt=""
                loading="lazy"
                className="size-20 rounded-sm object-cover"
              />
            </a>
          ))}
        </div>
      )}
      {review.reply && !writing && (
        <div className="rounded-md bg-surface px-4 py-3">
          <div className="font-semibold">
            {t("Royal Rent's reply", "رد رويال رينت")}
          </div>
          <p className="whitespace-pre-line">{review.reply}</p>
        </div>
      )}
      {writing && (
        <TextAreaField
          label={t("Your reply", "ردك")}
          rows={3}
          value={reply}
          onChange={setReply}
          hint={t(
            "Everyone who opens the apartment sees it.",
            "يظهر لكل من يفتح صفحة الشقة.",
          )}
        />
      )}
      <Actions>
        {writing ? (
          <>
            <Button
              variant="primary"
              small
              busy={save.isPending}
              onClick={() =>
                save.mutate({
                  reply,
                  ...(pending && { status: "published" }),
                })
              }
            >
              {pending
                ? t("Publish with reply", "نشر مع الرد")
                : t("Save reply", "حفظ الرد")}
            </Button>
            <Button small onClick={() => setWriting(false)}>
              {t("Back", "رجوع")}
            </Button>
          </>
        ) : (
          <>
            {review.status !== "published" && (
              <Button
                variant="primary"
                small
                busy={save.isPending}
                onClick={() => save.mutate({ status: "published" })}
              >
                {t("Publish review", "نشر التقييم")}
              </Button>
            )}
            <Button small onClick={() => setWriting(true)}>
              {review.reply
                ? t("Edit the reply", "تعديل الرد")
                : t("Write a reply", "كتابة رد")}
            </Button>
            {review.status !== "hidden" && (
              <Button
                variant="danger"
                small
                busy={save.isPending}
                onClick={() => save.mutate({ status: "hidden" })}
              >
                {t("Hide", "إخفاء")}
              </Button>
            )}
          </>
        )}
      </Actions>
    </Card>
  );
};

const Reviews = () => {
  const { t, number, count, label } = useI18n();
  const { tab, page, set, setPage } = useListState({ tab: "pending" });
  const query = useGet<Answer>("/reviews/manage", { tab, page });
  const summary = query.data?.summary;
  return (
    <Page
      title={t("Reviews", "التقييمات")}
      subtitle={
        summary &&
        summary.count > 0 &&
        t(
          `Average app rating ${summary.average} from ${count(summary.count, "review")}`,
          `متوسط التقييم في التطبيق ${summary.average} من ${count(summary.count, "review")}`,
        )
      }
    >
      <Toolbar>
        <Pills
          value={tab}
          onChange={(next) => set({ tab: next })}
          options={[
            {
              value: "pending",
              label: `${t("To publish", "بانتظار النشر")} (${number(query.data?.pending ?? 0)})`,
            },
            { value: "published", label: t("Published", "منشورة") },
            { value: "hidden", label: t("Hidden", "مخفية") },
          ]}
        />
        <AutoPublish />
      </Toolbar>
      <Load query={query}>
        {(data) => {
          const most = Math.max(
            1,
            ...data.summary.stars.map((item) => item.count),
          );
          return (
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] lg:gap-5">
              <div className="flex min-w-0 flex-col gap-4">
                {data.reviews.map((review) => (
                  <ReviewCard key={review._id} review={review} />
                ))}
                {!data.reviews.length && (
                  <Card>
                    <Empty>{t("No reviews here", "لا توجد تقييمات هنا")}</Empty>
                  </Card>
                )}
                {data.total > 0 && (
                  <Pagination
                    page={page}
                    pages={data.pages}
                    total={data.total}
                    shown={data.reviews.length}
                    size={10}
                    onChange={setPage}
                  />
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
                <Card
                  title={t("Rating breakdown", "توزيع التقييمات")}
                  action={
                    <strong className="text-price">
                      {data.summary.average || "–"}
                    </strong>
                  }
                >
                  {data.summary.stars.map((item) => (
                    <div
                      key={item.stars}
                      className="grid grid-cols-[60px_1fr_36px] items-center gap-3"
                    >
                      <span className="text-muted">
                        {t(
                          `${item.stars} ${item.stars === 1 ? "star" : "stars"}`,
                          {
                            1: "نجمة",
                            2: "نجمتان",
                          }[item.stars] ?? `${item.stars} نجوم`,
                        )}
                      </span>
                      <Bar percent={(item.count / most) * 100} />
                      <span className="text-end font-medium">
                        {number(item.count)}
                      </span>
                    </div>
                  ))}
                </Card>
                {data.summary.liked.some((item) => item.count > 0) && (
                  <Card title={t("What guests liked", "ما أعجب الضيوف")}>
                    {data.summary.liked.map((item) => (
                      <Row
                        key={item.name}
                        label={label(LIKED[item.name]) || item.name}
                      >
                        {number(item.count)}
                      </Row>
                    ))}
                  </Card>
                )}
                {data.topRated.length > 0 && (
                  <Card title={t("Top rated", "الأعلى تقييمًا")}>
                    {data.topRated.map((apartment) => (
                      <Row key={apartment._id} label={apartment.title}>
                        {apartment.average} · {count(apartment.count, "review")}
                      </Row>
                    ))}
                  </Card>
                )}
              </div>
            </div>
          );
        }}
      </Load>
    </Page>
  );
};

export default Reviews;
