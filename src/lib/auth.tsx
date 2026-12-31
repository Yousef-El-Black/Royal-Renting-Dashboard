import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  api,
  endSession,
  hasSession,
  saveTokens,
  whenSignedOut,
  type ApiError,
} from "./api";
import type { Permission, Staff } from "./types";

export type SignInAnswer = {
  accessToken: string;
  refreshToken: string;
  staff: Staff;
};

type Auth = {
  staff: Staff | null;
  // Reading the account when the dashboard opens.
  loading: boolean;
  error: ApiError | null;
  retry: () => void;
  can: (...anyOf: Permission[]) => boolean;
  signIn: (answer: SignInAnswer, remember: boolean) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const client = useQueryClient();
  const [staff, setStaff] = useState<Staff | null>(null);
  const [loading, setLoading] = useState(hasSession);
  const [error, setError] = useState<ApiError | null>(null);

  const load = useCallback(() => {
    if (!hasSession()) return;
    api
      .get<Staff>("/staff/me")
      .then((account) => {
        setStaff(account);
        setError(null);
      })
      .catch((failure: ApiError) => {
        if (failure.status !== 401) setError(failure);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    whenSignedOut(() => {
      setStaff(null);
      client.clear();
    });
    load();
  }, [client, load]);

  const value = useMemo<Auth>(
    () => ({
      staff,
      loading,
      error,
      retry: () => {
        setLoading(true);
        setError(null);
        load();
      },
      can: (...anyOf) =>
        !anyOf.length ||
        anyOf.some((item) => staff?.permissions.includes(item)),
      signIn: (answer, remember) => {
        saveTokens(answer, remember);
        client.clear();
        setError(null);
        setStaff(answer.staff);
      },
      signOut: async () => {
        await endSession();
        client.clear();
        setStaff(null);
      },
    }),
    [staff, loading, error, load, client],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
};

export const useAuth = () => useContext(AuthContext)!;
