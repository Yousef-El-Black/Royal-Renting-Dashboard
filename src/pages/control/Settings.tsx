import { ButtonLink, IconButton } from "../../components/Button";
import { ContentForm } from "../../components/ContentForm";
import { LocalFields, TextField, ToggleRow } from "../../components/fields";
import { Card, Notice } from "../../components/ui";
import { Page } from "../../layout/Page";
import { useI18n } from "../../lib/i18n";
import type { Settings as Value } from "../../lib/types";

// Languages that visitors of Cairo often read. The server accepts any code.
const MORE = [
  "fr",
  "de",
  "it",
  "es",
  "ru",
  "tr",
  "zh",
  "ja",
  "ko",
  "pt",
  "nl",
  "pl",
  "uk",
  "fa",
  "ur",
  "hi",
  "id",
];

const Settings = () => {
  const { t, lang } = useI18n();
  const names = new Intl.DisplayNames([lang], { type: "language" });
  return (
    <Page
      title={t("App settings", "إعدادات التطبيق")}
      subtitle={t(
        "Payment, sign-in, languages, contact details and app version",
        "الدفع والدخول واللغات وبيانات التواصل وإصدار التطبيق",
      )}
    >
      <Notice
        icon="clock"
        title={t("Times and booking rules", "الأوقات وقواعد الحجز")}
        action={
          <ButtonLink small to="/rules">
            {t("Open", "فتح الصفحة")}
          </ButtonLink>
        }
      >
        {t(
          "Check-in, check-out, cancellation, deadlines and fees are all on the Times and rules page.",
          "الوصول والمغادرة والإلغاء والمهل والرسوم مجمعة في صفحة «الأوقات والقواعد».",
        )}
      </Notice>
      <ContentForm
        name="settings"
        live
        save={t("Save settings", "حفظ الإعدادات")}
      >
        {(value, set, data) => {
          const change = <K extends keyof Value>(
            key: K,
            next: Partial<Value[K]>,
          ) => set({ ...value, [key]: { ...value[key], ...next } });
          const waiting = t("Not connected yet", "لم يتم الربط بعد");
          const paymob = data.connected?.paymob ? undefined : waiting;
          const unused = MORE.filter((code) => !(code in value.languages));
          return (
            <div className="gap-5 lg:columns-2 *:mb-4 *:break-inside-avoid lg:*:mb-5">
              <Card
                title={t("Paymob payment methods", "وسائل الدفع عبر Paymob")}
                note={paymob}
              >
                <ToggleRow
                  label={t("Bank cards", "البطاقات البنكية")}
                  note={t("Visa and Mastercard", "Visa وMastercard")}
                  checked={value.payments.cards}
                  onChange={(cards) => change("payments", { cards })}
                />
                <ToggleRow
                  label={t("Mobile wallets", "المحافظ الإلكترونية")}
                  note={t("Pay from the wallet number", "الدفع من رقم المحفظة")}
                  checked={value.payments.wallets}
                  onChange={(wallets) => change("payments", { wallets })}
                />
                <ToggleRow
                  label={t(
                    "Save card for next time",
                    "حفظ البطاقة للمرات القادمة",
                  )}
                  note={t(
                    "Stored by Paymob, never by us",
                    "تحفظها Paymob ولا تُخزَّن لدينا",
                  )}
                  checked={value.payments.saveCard}
                  onChange={(saveCard) => change("payments", { saveCard })}
                />
              </Card>
              <Card
                title={t(
                  "Contact details in the app",
                  "بيانات التواصل في التطبيق",
                )}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    label={t("WhatsApp", "واتساب")}
                    type="tel"
                    dir="ltr"
                    value={value.contact.whatsapp}
                    onChange={(whatsapp) => change("contact", { whatsapp })}
                    required
                  />
                  <TextField
                    label={t("Phone", "الهاتف")}
                    type="tel"
                    dir="ltr"
                    value={value.contact.phone}
                    onChange={(phone) => change("contact", { phone })}
                    required
                  />
                </div>
                <TextField
                  label={t("Email", "البريد الإلكتروني")}
                  type="email"
                  dir="ltr"
                  value={value.contact.email}
                  onChange={(email) => change("contact", { email })}
                  required
                />
                <LocalFields
                  label={{ en: "Address", ar: "العنوان" }}
                  value={value.contact.address}
                  onChange={(address) => change("contact", { address })}
                />
              </Card>
              <Card title={t("Sign in", "تسجيل الدخول")}>
                <ToggleRow
                  label={t("Email code", "رمز عبر البريد الإلكتروني")}
                  note={t(
                    "Always on: it is the only way in for now",
                    "مفعّل دائمًا لأنه وسيلة الدخول الوحيدة حاليًا",
                  )}
                  checked
                  disabled
                  onChange={() => {}}
                />
                <ToggleRow
                  label={t("Sign in with Google", "الدخول بحساب Google")}
                  note={waiting}
                  checked={value.signIn.google}
                  disabled
                  onChange={() => {}}
                />
                <ToggleRow
                  label={t("Sign in with Apple", "الدخول بحساب Apple")}
                  note={waiting}
                  checked={value.signIn.apple}
                  disabled
                  onChange={() => {}}
                />
                <ToggleRow
                  label={t("Browse without an account", "التصفح من دون حساب")}
                  note={t(
                    "Sign-in is only asked for when booking",
                    "يُطلب الدخول عند الحجز فقط",
                  )}
                  checked={value.signIn.browseWithoutAccount}
                  onChange={(browseWithoutAccount) =>
                    change("signIn", { browseWithoutAccount })
                  }
                />
              </Card>
              <Card
                title={t("Languages", "اللغات")}
                note={t(
                  "Guests can choose one in their account",
                  "يختار الضيف لغته من حسابه",
                )}
              >
                {Object.entries(value.languages).map(([code, on]) => (
                  <div key={code} className="flex items-center gap-2">
                    <div className="flex-1">
                      <ToggleRow
                        label={names.of(code) ?? code}
                        checked={on}
                        onChange={(next) =>
                          change("languages", { [code]: next })
                        }
                      />
                    </div>
                    {code !== "ar" && code !== "en" && (
                      <IconButton
                        icon="trash"
                        label={t("Remove language", "إزالة اللغة")}
                        onClick={() => {
                          const { [code]: _removed, ...languages } =
                            value.languages;
                          set({ ...value, languages });
                        }}
                      />
                    )}
                  </div>
                ))}
                <select
                  aria-label={t("Add a language", "إضافة لغة")}
                  value=""
                  onChange={(event) =>
                    change("languages", { [event.target.value]: true })
                  }
                  className="h-11 rounded-md border border-line-strong bg-white px-3"
                >
                  <option value="">{t("Add a language", "إضافة لغة")}</option>
                  {unused.map((code) => (
                    <option key={code} value={code}>
                      {names.of(code)}
                    </option>
                  ))}
                </select>
                <p className="text-caption text-muted">
                  {t(
                    "A new language gets its own box in every text. Texts without a translation show in English.",
                    "اللغة الجديدة تضيف خانة لها في كل النصوص، والنص غير المترجم يظهر بالإنجليزية.",
                  )}
                </p>
              </Card>
              <Card
                title={t(
                  "App version and maintenance",
                  "إصدار التطبيق والصيانة",
                )}
              >
                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    label={t("iPhone version", "إصدار iPhone")}
                    dir="ltr"
                    pattern="\d+\.\d+\.\d+"
                    placeholder="1.0.0"
                    value={value.version.ios}
                    onChange={(ios) => change("version", { ios })}
                    required
                  />
                  <TextField
                    label={t("Android version", "إصدار Android")}
                    dir="ltr"
                    pattern="\d+\.\d+\.\d+"
                    placeholder="1.0.0"
                    value={value.version.android}
                    onChange={(android) => change("version", { android })}
                    required
                  />
                </div>
                <ToggleRow
                  label={t("Require guests to update", "إلزام الضيوف بالتحديث")}
                  note={t(
                    "Older versions show the update screen",
                    "تظهر شاشة التحديث للإصدارات الأقدم",
                  )}
                  checked={value.version.required}
                  onChange={(required) => change("version", { required })}
                />
                <ToggleRow
                  label={t("Maintenance mode", "وضع الصيانة")}
                  note={t(
                    "Stops booking and shows guests a message",
                    "يوقف الحجز ويعرض رسالة للضيوف",
                  )}
                  checked={value.maintenance.on}
                  onChange={(on) => change("maintenance", { on })}
                />
                {value.maintenance.on && (
                  <LocalFields
                    label={{ en: "Message", ar: "الرسالة" }}
                    rows={2}
                    value={value.maintenance.message}
                    onChange={(message) => change("maintenance", { message })}
                    required
                  />
                )}
              </Card>
            </div>
          );
        }}
      </ContentForm>
    </Page>
  );
};

export default Settings;
