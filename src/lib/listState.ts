import { useSearchParams } from "react-router";

// The tab, filters and page of a list live in the address, so going back or
// sharing the link shows the same list.
export const useListState = <T extends Record<string, string>>(start: T) => {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(
    Object.entries(start).map(([key, value]) => [
      key,
      params.get(key) ?? value,
    ]),
  ) as T;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const change = (next: Record<string, string>) =>
    setParams(
      (old) => {
        const result = new URLSearchParams(old);
        Object.entries(next).forEach(([key, value]) =>
          value && value !== start[key]
            ? result.set(key, value)
            : result.delete(key),
        );
        return result;
      },
      { replace: true },
    );
  return {
    ...values,
    page,
    // A new filter starts from the first page.
    set: (next: Partial<T>) =>
      change({ ...next, page: "" } as Record<string, string>),
    setPage: (value: number) =>
      change({ page: value > 1 ? String(value) : "" }),
  };
};
