import { useId, useState } from "react";
import logo from "../../assets/logo.png";
import { Button } from "../../components/Button";
import { ContentForm } from "../../components/ContentForm";
import { LocalFields, NumberField, ToggleRow } from "../../components/fields";
import { ImageField } from "../../components/ImageField";
import { useToast } from "../../components/Toast";
import { Card } from "../../components/ui";
import { Page } from "../../layout/Page";
import { api, imageUrl, type ApiError } from "../../lib/api";
import { useI18n, type Words } from "../../lib/i18n";
import type { Identity as Value } from "../../lib/types";

const COLOURS: Record<keyof Value["colours"], Words> = {
  primary: { en: "Primary", ar: "الأساسي" },
  background: { en: "Background", ar: "الخلفية" },
  surfaces: { en: "Surfaces", ar: "الأسطح" },
  accent: { en: "Gold accent", ar: "اللمسة الذهبية" },
  secondaryText: { en: "Secondary text", ar: "النص الثانوي" },
};

const ColourField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) => {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <span className="flex items-center gap-2">
        <input
          type="text"
          dir="ltr"
          aria-label={label}
          value={value}
          pattern="#[0-9a-fA-F]{6}"
          maxLength={7}
          required
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-24 rounded-sm border border-line-strong px-2 text-center uppercase"
        />
        <input
          id={id}
          type="color"
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
          onChange={(event) => onChange(event.target.value)}
          className="size-9 cursor-pointer rounded-sm border border-line-strong bg-white p-0.5"
        />
      </span>
    </div>
  );
};

// Fills the page with the original design, which can still be undone.
const RestoreButton = ({ set }: { set: (value: Value) => void }) => {
  const { t } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const restore = async () => {
    setBusy(true);
    try {
      set(await api.get<Value>("/content/manage/identity/original"));
      toast(
        t(
          "The original design is here. Publish it to use it.",
          "عاد التصميم الأصلي. انشره ليظهر في التطبيق.",
        ),
      );
    } catch (error) {
      toast((error as ApiError).message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button busy={busy} onClick={() => void restore()}>
      {t("Restore original design", "استعادة التصميم الأصلي")}
    </Button>
  );
};

const Identity = () => {
  const { t, label, pick } = useI18n();
  return (
    <Page
      title={t("App identity", "هوية التطبيق")}
      subtitle={t(
        "Logo, colours and splash screen",
        "الشعار والألوان وشاشة البداية",
      )}
    >
      <ContentForm name="identity" extra={(set) => <RestoreButton set={set} />}>
        {(value, set) => {
          const change = (next: Partial<Value>) => set({ ...value, ...next });
          return (
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-5">
              <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
                <Card title={t("Logo", "الشعار")}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ImageField
                      label={t("On light", "على خلفية فاتحة")}
                      imageId={value.logoOnLight.imageId}
                      fallback={logo}
                      onChange={(imageId) =>
                        change({ logoOnLight: { imageId } })
                      }
                    />
                    <ImageField
                      label={t("On dark", "على خلفية داكنة")}
                      imageId={value.logoOnDark.imageId}
                      fallback={logo}
                      onChange={(imageId) =>
                        change({ logoOnDark: { imageId } })
                      }
                      dark
                    />
                  </div>
                </Card>
                <Card title={t("Colours", "الألوان")}>
                  {(Object.keys(COLOURS) as (keyof typeof COLOURS)[]).map(
                    (key) => (
                      <ColourField
                        key={key}
                        label={label(COLOURS[key])}
                        value={value.colours[key]}
                        onChange={(colour) =>
                          change({
                            colours: { ...value.colours, [key]: colour },
                          })
                        }
                      />
                    ),
                  )}
                </Card>
                <Card title={t("General look", "المظهر العام")}>
                  <ToggleRow
                    label={t("Floating WhatsApp button", "زر واتساب العائم")}
                    note={t(
                      "Shows on the apartment page",
                      "يظهر في صفحة الشقة",
                    )}
                    checked={value.whatsappButton}
                    onChange={(whatsappButton) => change({ whatsappButton })}
                  />
                  <ToggleRow
                    label={t("Apartment badges", "شارات الشقق")}
                    note={t(
                      "“Guest favourite” and “Free cancellation”",
                      "«مفضّلة عند الضيوف» و«إلغاء مجاني»",
                    )}
                    checked={value.apartmentBadges}
                    onChange={(apartmentBadges) => change({ apartmentBadges })}
                  />
                  <ToggleRow
                    label={t("Welcome screens", "شاشات الترحيب")}
                    note={t(
                      "The first time the app is opened",
                      "عند فتح التطبيق لأول مرة",
                    )}
                    checked={value.welcomeScreens}
                    onChange={(welcomeScreens) => change({ welcomeScreens })}
                  />
                </Card>
              </div>
              <Card title={t("Splash screen", "شاشة البداية")}>
                <div
                  className="mx-auto flex h-96 w-full max-w-[220px] flex-col items-center justify-center gap-4 rounded-[28px] border-[6px] border-ink px-4 text-center text-caption"
                  style={{
                    background: value.colours.primary,
                    color: value.colours.background,
                  }}
                >
                  <img
                    src={
                      value.logoOnDark.imageId
                        ? imageUrl(value.logoOnDark.imageId)
                        : logo
                    }
                    alt=""
                    className={`w-28 ${value.logoOnDark.imageId ? "" : "invert"}`}
                  />
                  {pick(value.splash.text)}
                </div>
                <LocalFields
                  label={{ en: "Text", ar: "النص" }}
                  value={value.splash.text}
                  onChange={(text) =>
                    change({ splash: { ...value.splash, text } })
                  }
                />
                <NumberField
                  label={t("Shows for, seconds", "مدة الظهور بالثواني")}
                  min={0.5}
                  max={5}
                  step={0.5}
                  value={value.splash.seconds}
                  onChange={(seconds) =>
                    change({
                      splash: { ...value.splash, seconds: seconds as number },
                    })
                  }
                  required
                />
              </Card>
            </div>
          );
        }}
      </ContentForm>
    </Page>
  );
};

export default Identity;
