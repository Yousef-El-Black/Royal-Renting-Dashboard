import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import { Checkbox, TextField } from "../../components/fields";
import { Ltr, Notice } from "../../components/ui";
import { api, type ApiError } from "../../lib/api";
import { useAuth, type SignInAnswer } from "../../lib/auth";
import { useI18n } from "../../lib/i18n";
import { AuthFrame } from "./AuthFrame";

type Challenge = { challengeToken: string; resendAfterSeconds: number };

export const SignIn = () => {
  const { t, count } = useI18n();
  const { signIn } = useAuth();
  const [form, setForm] = useState({
    email: "",
    password: "",
    remember: false,
  });
  const [challenge, setChallenge] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    if (!wait) return;
    const tick = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(tick);
  }, [wait]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(failure as ApiError);
      const { retryAfterSeconds } = failure as ApiError;
      if (retryAfterSeconds) setWait(retryAfterSeconds);
    } finally {
      setBusy(false);
    }
  };
  const sendCode = () =>
    run(async () => {
      const answer = await api.post<Challenge>("/auth/staff/login", form);
      setChallenge(answer.challengeToken);
      setWait(answer.resendAfterSeconds);
      setCode("");
    });
  const verify = () =>
    run(async () => {
      const answer = await api.post<SignInAnswer>("/auth/staff/verify", {
        challengeToken: challenge,
        code,
      });
      signIn(answer, form.remember);
    });
  const submit = (action: () => Promise<void>) => (event: FormEvent) => {
    event.preventDefault();
    void action();
  };

  if (challenge) {
    return (
      <AuthFrame
        title={t("Enter the code", "أدخل رمز التحقق")}
        subtitle={
          <>
            {t("We sent a 6-digit code to", "أرسلنا رمزًا من 6 أرقام إلى")}{" "}
            <Ltr>{form.email}</Ltr>
          </>
        }
      >
        <form onSubmit={submit(verify)} className="flex flex-col gap-4">
          <TextField
            label={t("Code", "الرمز")}
            value={code}
            onChange={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            dir="ltr"
            autoFocus
            required
          />
          {error && <Notice tone="danger">{error.message}</Notice>}
          <Button
            type="submit"
            variant="primary"
            busy={busy}
            disabled={code.length < 6}
          >
            {t("Sign in", "تسجيل الدخول")}
          </Button>
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="text"
              small
              disabled={wait > 0 || busy}
              onClick={() => void sendCode()}
            >
              {wait > 0
                ? t(
                    `Send again in ${count(wait, "second")}`,
                    `إعادة الإرسال بعد ${count(wait, "second")}`,
                  )
                : t("Send the code again", "إعادة إرسال الرمز")}
            </Button>
            <Button
              variant="text"
              small
              onClick={() => {
                setChallenge(null);
                setError(null);
              }}
            >
              {t("Back", "رجوع")}
            </Button>
          </div>
        </form>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame
      title={t("Sign in", "تسجيل الدخول")}
      subtitle={t("Royal Rent app dashboard", "لوحة تحكم تطبيق رويال رينت")}
    >
      <form onSubmit={submit(sendCode)} className="flex flex-col gap-4">
        <TextField
          label={t("Email", "البريد الإلكتروني")}
          type="email"
          autoComplete="username"
          dir="ltr"
          placeholder="name@royalrentgroup.com"
          value={form.email}
          onChange={(email) => setForm({ ...form, email })}
          error={error?.field("email")}
          required
        />
        <TextField
          label={t("Password", "كلمة المرور")}
          type="password"
          autoComplete="current-password"
          dir="ltr"
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
          required
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Checkbox
            checked={form.remember}
            onChange={(remember) => setForm({ ...form, remember })}
            label={t("Remember this device", "تذكّر هذا الجهاز")}
          />
          <Link
            to="/forgot-password"
            className="font-medium underline-offset-4 hover:underline"
          >
            {t("Forgot password?", "نسيت كلمة المرور؟")}
          </Link>
        </div>
        {error && !error.fields.length && (
          <Notice tone="danger">{error.message}</Notice>
        )}
        <Button
          type="submit"
          variant="primary"
          busy={busy}
          disabled={wait > 0 && Boolean(error)}
        >
          {t("Continue", "متابعة")}
        </Button>
        <p className="text-center text-caption text-muted">
          {t(
            "We'll email you a code to finish signing in.",
            "سيصلك رمز تحقق على بريدك لإتمام الدخول.",
          )}
        </p>
      </form>
    </AuthFrame>
  );
};
