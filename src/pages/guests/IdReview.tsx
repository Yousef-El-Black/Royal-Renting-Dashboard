import { useEffect, useState } from "react";
import { Button, ButtonLink } from "../../components/Button";
import { Checkbox } from "../../components/fields";
import { ReasonDialog } from "../../components/ReasonDialog";
import {
  Actions,
  Card,
  Empty,
  Failed,
  Load,
  Pagination,
  Pills,
  Row,
  StatusBadge,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api, type ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { ID_STATUSES, ID_TYPES } from "../../lib/labels";
import { useListState } from "../../lib/listState";
import type { IdDocument, Page as List, Rules } from "../../lib/types";

// The photo needs the staff member's key, so it can't be a plain <img> link.
// It stays out of the page's cache and is dropped when the page closes.
const IdPhoto = ({ path, label }: { path: string; label: string }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  useEffect(() => {
    let open = true;
    let made: string | undefined;
    api
      .blob(path)
      .then((blob) => {
        if (!open) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      })
      .catch((failure: ApiError) => open && setError(failure));
    return () => {
      open = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [path]);
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      {url ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img
            src={url}
            alt={label}
            className="aspect-[1.6] w-full rounded-md border border-line bg-surface object-contain"
          />
        </a>
      ) : error ? (
        <Failed error={error} />
      ) : (
        <span className="aspect-[1.6] w-full animate-pulse rounded-md bg-surface" />
      )}
      <figcaption className="text-caption text-muted">{label}</figcaption>
    </figure>
  );
};

const Document = ({ document }: { document: IdDocument }) => {
  const { t, label, moment, day, pick } = useI18n();
  const { can } = useAuth();
  const [checks, setChecks] = useState([false, false, false]);
  const [declining, setDeclining] = useState(false);
  const pending = document.status === "pending";
  const path = `/id-documents/${document._id}`;
  const { uploadedAt } = document;
  const accept = useSave(() => api.post(`${path}/accept`, { uploadedAt }), {
    done: t("Document accepted", "تم قبول المستند"),
  });
  const decline = useSave(
    (reason: string) => api.post(`${path}/decline`, { uploadedAt, reason }),
    {
      done: t(
        "The guest was asked to upload again",
        "طُلب من الضيف إعادة الرفع",
      ),
      onDone: () => setDeclining(false),
    },
  );
  const list = [
    t("Name matches the booking", "الاسم مطابق لاسم صاحب الحجز"),
    t("Photo is clear and not cropped", "الصورة واضحة وغير مقصوصة"),
    t("Document is still valid", "المستند ساري المفعول"),
  ];
  return (
    <Card
      title={t(
        `${document.guestName}'s document`,
        `مستند ${document.guestName}`,
      )}
      action={<StatusBadge status={ID_STATUSES[document.status]} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {document.sides.map((side) => (
          <IdPhoto
            key={side + uploadedAt}
            path={`${path}/photos/${side}`}
            label={
              document.type === "passport"
                ? t("Passport photo page", "صفحة بيانات الجواز")
                : side === "front"
                  ? t("ID front", "وجه البطاقة")
                  : t("ID back", "ظهر البطاقة")
            }
          />
        ))}
      </div>
      <Row label={t("Name on account", "الاسم في الحساب")}>
        {document.guestName}
      </Row>
      {document.nextStay && (
        <Row label={t("Name on the booking", "الاسم في الحجز")}>
          {document.nextStay.guestName}
        </Row>
      )}
      <Row label={t("Document type", "نوع المستند")}>
        {label(ID_TYPES[document.type])}
      </Row>
      <Row label={t("Uploaded", "تاريخ الرفع")}>{moment(uploadedAt)}</Row>
      {document.nextStay && (
        <Row label={t("Next stay", "الإقامة القادمة")}>
          {pick(document.nextStay.apartmentTitle)} ·{" "}
          {day(document.nextStay.checkIn)}
        </Row>
      )}
      {document.decidedBy && document.decidedAt && (
        <Row label={t("Reviewed by", "راجعه")}>
          {document.decidedBy} · {moment(document.decidedAt)}
        </Row>
      )}
      {document.declineReason && (
        <Row label={t("Reason", "السبب")}>{document.declineReason}</Row>
      )}
      {pending && (
        <>
          <h3 className="font-semibold">{t("Checklist", "قائمة التحقق")}</h3>
          {list.map((text, index) => (
            <Checkbox
              key={text}
              label={text}
              checked={checks[index]}
              onChange={(on) =>
                setChecks(checks.map((old, at) => (at === index ? on : old)))
              }
            />
          ))}
          <Actions>
            <Button
              variant="primary"
              icon="check"
              disabled={!checks.every(Boolean)}
              busy={accept.isPending}
              onClick={() => accept.mutate()}
            >
              {t("Accept document", "قبول المستند")}
            </Button>
            <Button variant="danger" onClick={() => setDeclining(true)}>
              {t("Reject and ask again", "رفض وطلب إعادة الرفع")}
            </Button>
          </Actions>
        </>
      )}
      {can("bookings:manage") && (
        <ButtonLink
          to={`/guests/${document.guestId}`}
          variant="text"
          small
          className="self-start"
        >
          {t("Open the guest's profile", "فتح ملف الضيف")}
        </ButtonLink>
      )}
      {declining && (
        <ReasonDialog
          title={t("Reject and ask again", "رفض وطلب إعادة الرفع")}
          submit={t("Reject", "رفض")}
          busy={decline.isPending}
          onClose={() => setDeclining(false)}
          onSubmit={(reason) => decline.mutate(reason)}
        />
      )}
    </Card>
  );
};

const IdReview = () => {
  const { t, number, count, ago, label, day, pick } = useI18n();
  const { tab, page, set, setPage } = useListState({ tab: "pending" });
  const [chosen, setChosen] = useState<string | null>(null);
  const { data: rules } = useGet<Rules>("/booking-rules");
  const query = useGet<List<"documents", IdDocument> & { pending: number }>(
    "/id-documents",
    { tab, page },
  );
  const pending = query.data?.pending ?? 0;
  return (
    <Page
      title={t("ID review", "مراجعة الهوية")}
      subtitle={
        query.data &&
        rules &&
        t(
          `${count(pending, "document")} waiting · Guests are told ${count(rules.idReviewHours, "hour")}`,
          `${count(pending, "document")} بانتظار المراجعة · المدة المعلنة للضيف ${count(rules.idReviewHours, "hour")}`,
        )
      }
    >
      <Pills
        value={tab}
        onChange={(next) => {
          setChosen(null);
          set({ tab: next });
        }}
        options={[
          {
            value: "pending",
            label: `${t("To review", "بانتظار المراجعة")} (${number(pending)})`,
          },
          { value: "accepted", label: t("Accepted", "مقبولة") },
          { value: "declined", label: t("Declined", "مرفوضة") },
        ]}
      />
      <Load query={query}>
        {({ documents, pages, total }) => {
          const open =
            documents.find(({ _id }) => _id === chosen) ?? documents[0];
          if (!open) {
            return (
              <Card>
                <Empty>{t("No documents here", "لا توجد مستندات هنا")}</Empty>
              </Card>
            );
          }
          return (
            <div className="grid items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-5">
              <div className="flex flex-col gap-3">
                {documents.map((document) => (
                  <button
                    key={document._id}
                    type="button"
                    aria-pressed={document === open}
                    onClick={() => setChosen(document._id)}
                    className={`flex flex-col gap-1.5 rounded-lg border bg-white p-4 text-start ${
                      document === open
                        ? "border-ink"
                        : "border-line hover:border-line-strong"
                    }`}
                  >
                    <span className="flex w-full items-center justify-between gap-3">
                      <strong className="font-semibold">
                        {document.guestName}
                      </strong>
                      <span className="text-caption text-muted">
                        {ago(document.uploadedAt)}
                      </span>
                    </span>
                    <span>{label(ID_TYPES[document.type])}</span>
                    {document.nextStay && (
                      <span className="text-caption text-muted">
                        {t(
                          `Arrives ${day(document.nextStay.checkIn)}`,
                          `الوصول ${day(document.nextStay.checkIn)}`,
                        )}{" "}
                        · {pick(document.nextStay.apartmentTitle)}
                      </span>
                    )}
                  </button>
                ))}
                {pages > 1 && (
                  <Pagination
                    {...{ page, pages, total }}
                    shown={documents.length}
                    size={20}
                    onChange={setPage}
                  />
                )}
              </div>
              <Document key={open._id + open.uploadedAt} document={open} />
            </div>
          );
        }}
      </Load>
    </Page>
  );
};

export default IdReview;
