import { useEffect } from "react";

// The browser asks before closing a page with changes that weren't saved.
export const useUnsaved = (dirty: boolean) =>
  useEffect(() => {
    if (!dirty) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
