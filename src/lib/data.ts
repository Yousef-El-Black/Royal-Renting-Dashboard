import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useToast } from "../components/Toast";
import { api, withParams, type ApiError } from "./api";
import { useI18n } from "./i18n";

type Params = Parameters<typeof withParams>[1];

// Reads from the server. The language is part of the key, because the server
// answers in it.
export const useGet = <T>(path: string, params?: Params, enabled = true) => {
  const { lang } = useI18n();
  return useQuery<T, ApiError>({
    queryKey: [withParams(path, params), lang],
    queryFn: () => api.get<T>(path, params),
    placeholderData: keepPreviousData,
    enabled,
  });
};

// Changes something, says so, and reads everything on the screen again.
export const useSave = <Input = void, Output = unknown>(
  action: (input: Input) => Promise<Output>,
  { done, onDone }: { done?: string; onDone?: (output: Output) => void } = {},
) => {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation<Output, ApiError, Input>({
    mutationFn: action,
    onSuccess: (output) => {
      void client.invalidateQueries();
      if (done) toast(done);
      onDone?.(output);
    },
    onError: (error) =>
      toast(error.fields[0]?.message ?? error.message, "error"),
  });
};
