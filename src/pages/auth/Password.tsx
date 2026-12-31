import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { Button, ButtonLink } from "../../components/Button";
import { TextField } from "../../components/fields";
import { Notice } from "../../components/ui";
import { api, type ApiError } from "../../lib/api";
import { useI18n } from "../../lib/i18n";
import { AuthFrame } from "./AuthFrame";

const useSubmit = (action: () => Promise<unknown>) => {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setState("busy");
    setError(null);
    try {
      await action();
      setState("done");
    } catch (failure) {
      setError(failure as ApiError);
      setState("idle");
    }
  };
  return { state, error, submit };
};

export const ForgotPassword = () => {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const { state, error, submit } = useSubmit(() =>
    api.post("/auth/staff/forgot-password", { email }),
  );
  return (
    <AuthFrame
      title={t("Forgot password?", "نسيت كلمة المرور؟")}
      subtitle={t(
        "We'll email you a link to choose a new one.",
        "سنرسل إلى بريدك رابطًا لاختيار كلمة مرور جديدة.",
      )}
    >
      {state === "done" ? (
        <Notice tone="success" icon="mail">
          {t(
            "If this email belongs to a member, the link is on its way.",
            "إذا كان هذا البريد مسجلًا لعضو في الفريق، فسيصله الرابط خلال دقائق.",
          )}
        </Notice>
      ) : (
        <form
          onSubmit={(event) => void submit(event)}
          className="flex flex-col gap-4"
        >
          <TextField
            label={t("Email", "البريد الإلكتروني")}
            type="email"
            autoComplete="username"
            dir="ltr"
            value={email}
            onChange={setEmail}
            error={error?.message}
            required
          />
          <Button type="submit" variant="primary" busy={state === "busy"}>
            {t("Send the link", "إرسال الرابط")}
          </Button>
        </form>
      )}
      <Link to="/" className="self-start font-medium hover:underline">
        {t("Back to sign in", "العودة إلى تسجيل الدخول")}
      </Link>
    </AuthFrame>
  );
};

const MIN_LENGTH = 10;

// Opened from the link in an invitation or a "forgot password" email.
export const SetPassword = () => {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const token = params.get("token") ?? "";
  const { state, error, submit } = useSubmit(() =>
    api.post("/auth/staff/set-password", { token, password }),
  );
  const different = again !== "" && again !== password;
  return (
    <AuthFrame
      title={t("Choose a password", "اختر كلمة المرور")}
      subtitle={t(
        `At least ${MIN_LENGTH} characters.`,
        `${MIN_LENGTH} أحرف على الأقل.`,
      )}
    >
      {!token ? (
        <Notice tone="danger">
          {t(
            "Open the full link from the email.",
            "افتح الرابط كاملًا من رسالة البريد الإلكتروني.",
          )}
        </Notice>
      ) : state === "done" ? (
        <>
          <Notice tone="success" icon="check">
            {t("Your password is saved.", "تم حفظ كلمة المرور.")}
          </Notice>
          <ButtonLink to="/" variant="primary">
            {t("Sign in", "تسجيل الدخول")}
          </ButtonLink>
        </>
      ) : (
        <form
          onSubmit={(event) => void submit(event)}
          className="flex flex-col gap-4"
        >
          <TextField
            label={t("New password", "كلمة المرور الجديدة")}
            type="password"
            autoComplete="new-password"
            dir="ltr"
            minLength={MIN_LENGTH}
            value={password}
            onChange={setPassword}
            required
          />
          <TextField
            label={t("Repeat the password", "تأكيد كلمة المرور")}
            type="password"
            autoComplete="new-password"
            dir="ltr"
            value={again}
            onChange={setAgain}
            error={
              different
                ? t(
                    "The two passwords are different",
                    "كلمتا المرور غير متطابقتين",
                  )
                : undefined
            }
            required
          />
          {error && (
            <Notice tone="danger">
              {error.fields[0]?.message ?? error.message}
            </Notice>
          )}
          <Button
            type="submit"
            variant="primary"
            busy={state === "busy"}
            disabled={different || !again}
          >
            {t("Save password", "حفظ كلمة المرور")}
          </Button>
        </form>
      )}
    </AuthFrame>
  );
};
