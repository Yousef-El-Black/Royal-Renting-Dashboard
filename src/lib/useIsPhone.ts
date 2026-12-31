import { useSyncExternalStore } from "react";

// The "lg" width of index.css, for what CSS alone can't change.
const query = window.matchMedia("(max-width: 1079.98px)");

export const useIsPhone = () =>
  useSyncExternalStore(
    (change) => {
      query.addEventListener("change", change);
      return () => query.removeEventListener("change", change);
    },
    () => query.matches,
  );
