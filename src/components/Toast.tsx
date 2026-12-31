import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "./Icon";

type Toast = { id: number; text: string; tone: "success" | "error" };
type Show = (text: string, tone?: Toast["tone"]) => void;

const ToastContext = createContext<Show>(() => {});

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const lastId = useRef(0);
  const show = useCallback<Show>((text, tone = "success") => {
    const id = ++lastId.current;
    setToasts((list) => [...list.slice(-2), { id, text, tone }]);
    setTimeout(
      () => setToasts((list) => list.filter((item) => item.id !== id)),
      tone === "error" ? 7000 : 4000,
    );
  }, []);
  const box = useRef<HTMLDivElement>(null);
  // Shown again for each message, to stay above a dialog that opened later.
  useEffect(() => {
    if (box.current?.matches(":popover-open")) box.current.hidePopover();
    if (toasts.length) box.current?.showPopover();
  }, [toasts]);
  return (
    <ToastContext value={show}>
      {children}
      <div
        ref={box}
        popover="manual"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-auto bottom-24 m-0 w-auto flex-col items-center gap-2 overflow-visible border-0 bg-transparent p-0 open:flex lg:bottom-8"
      >
        {toasts.map(({ id, text, tone }) => (
          <div
            key={id}
            role={tone === "error" ? "alert" : undefined}
            className={`flex max-w-md items-center gap-3 rounded-md px-4 py-3 font-medium text-white ${
              tone === "error" ? "bg-danger" : "bg-ink"
            }`}
          >
            <Icon name={tone === "error" ? "close" : "check"} size={18} />
            {text}
          </div>
        ))}
      </div>
    </ToastContext>
  );
};

export const useToast = () => useContext(ToastContext);
