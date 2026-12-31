import { Component, type ReactNode } from "react";
import { useI18n } from "../lib/i18n";
import { Button } from "./Button";

const Broken = () => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="text-muted">
        {t(
          "This page couldn't open. Reload it to try again.",
          "تعذّر فتح هذه الصفحة. أعد تحميلها للمحاولة من جديد.",
        )}
      </p>
      <Button icon="refresh" onClick={() => window.location.reload()}>
        {t("Reload", "إعادة التحميل")}
      </Button>
    </div>
  );
};

// Keeps the menu working when one page fails, for example when a new version
// was deployed while the dashboard was open.
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? <Broken /> : this.props.children;
  }
}
