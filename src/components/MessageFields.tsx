import { useI18n, type Words } from "../lib/i18n";
import { readFields, showFields } from "../lib/messages";
import type { LocalText } from "../lib/types";
import { LocalFields } from "./fields";

const mapWords = (words: LocalText, change: (text: string) => string) =>
  Object.fromEntries(
    Object.entries(words).map(([code, text]) => [code, change(text ?? "")]),
  ) as LocalText;

// Text boxes for a message that has fields to fill in.
export const MessageFields = ({
  value,
  onChange,
  ...rest
}: {
  label: Words;
  value: LocalText;
  onChange: (value: LocalText) => void;
  rows?: number;
}) => {
  const { lang } = useI18n();
  return (
    <LocalFields
      {...rest}
      value={mapWords(value, (text) => showFields(text, lang))}
      onChange={(words) => onChange(mapWords(words, readFields))}
      required
    />
  );
};
