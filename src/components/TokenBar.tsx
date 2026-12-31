import { useI18n } from "../lib/i18n";

// Fields the server fills in, such as the guest's name. The button writes one
// where the cursor is, which also keeps the browser's undo working.
export const TokenBar = ({
  title,
  tokens,
}: {
  title: string;
  tokens: { token: string; label: string; example?: string }[];
}) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium">{title}</span>
      <div className="flex flex-wrap gap-2">
        {tokens.map(({ token, label, example }) => (
          <button
            key={token}
            type="button"
            title={example}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              const field = document.activeElement;
              if (
                field instanceof HTMLTextAreaElement ||
                field instanceof HTMLInputElement
              ) {
                document.execCommand("insertText", false, `{${token}}`);
              }
            }}
            className="rounded-full bg-surface px-3 py-1.5 text-caption hover:bg-line"
          >
            {label}
          </button>
        ))}
      </div>
      <span className="text-caption text-muted">
        {t(
          "Click inside the text, then choose a field to add it there.",
          "ضع المؤشر داخل النص ثم اختر الحقل لإضافته في مكانه.",
        )}
      </span>
    </div>
  );
};
