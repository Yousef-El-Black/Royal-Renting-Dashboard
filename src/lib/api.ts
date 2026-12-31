import { currentLanguage } from "./language";
import { translateServer } from "./serverMessages";

const ADDRESS =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:3000/api" : "");
const BASE = ADDRESS.replace(/\/+$/, "");
const STORAGE_KEY = "royal-rent-session";

type Tokens = { accessToken: string; refreshToken: string };
type FieldError = { field: string; message: string };

export class ApiError extends Error {
  readonly status: number;
  readonly fields: FieldError[];
  readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    message: string,
    fields: FieldError[] = [],
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  // The message of one input, when the server refused its value.
  field(name: string) {
    return this.fields.find(
      ({ field }) => field === name || field.startsWith(`${name}.`),
    )?.message;
  }
}

// Kept after the browser closes only with "Remember this device".
const stores = () => [localStorage, sessionStorage];
const readTokens = (): Tokens | null => {
  const saved = stores()
    .map((store) => store.getItem(STORAGE_KEY))
    .find(Boolean);
  return saved ? (JSON.parse(saved) as Tokens) : null;
};

export const saveTokens = (
  { accessToken, refreshToken }: Tokens,
  remember = localStorage.getItem(STORAGE_KEY) !== null,
) => {
  clearTokens();
  (remember ? localStorage : sessionStorage).setItem(
    STORAGE_KEY,
    JSON.stringify({ accessToken, refreshToken }),
  );
};
export const clearTokens = () =>
  stores().forEach((store) => store.removeItem(STORAGE_KEY));
export const hasSession = () => readTokens() !== null;

let onSignedOut = () => {};
export const whenSignedOut = (action: () => void) => {
  onSignedOut = action;
};

const readError = async (response: Response) => {
  const body = await response.json().catch(() => ({}));
  const fields = ((body.errors ?? []) as FieldError[]).map((item) => ({
    field: item.field,
    message: translateServer(item.message),
  }));
  return new ApiError(
    response.status,
    translateServer(body.message ?? "Something went wrong"),
    fields,
    body.retryAfterSeconds,
  );
};

const send = async (path: string, init: RequestInit, token?: string) => {
  if (!BASE) {
    throw new ApiError(0, translateServer("VITE_API_URL is not set"));
  }
  const headers = new Headers(init.headers);
  headers.set("X-Locale", currentLanguage());
  if (token) headers.set("Authorization", `Bearer ${token}`);
  try {
    return await fetch(`${BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, translateServer("Can't reach the server"));
  }
};

// Each refresh token works once, so only one request (in one tab) may use it.
// Browsers have locks on https and localhost only. Elsewhere, tabs don't wait.
let queue: Promise<unknown> = Promise.resolve();
const oneAtATime = <T>(action: () => Promise<T>): Promise<T> => {
  if (navigator.locks) {
    return navigator.locks.request("royal-rent-refresh", action) as Promise<T>;
  }
  const result = queue.then(action, action);
  queue = result.catch(() => {});
  return result;
};

const refresh = (used: string) =>
  oneAtATime(async (): Promise<string | null> => {
    const tokens = readTokens();
    if (!tokens) return null;
    if (tokens.accessToken !== used) return tokens.accessToken;
    const response = await send("/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    if (response.ok) {
      const next = (await response.json()) as Tokens;
      saveTokens(next);
      return next.accessToken;
    }
    // Busy or broken servers don't end the session.
    if (response.status !== 401 && response.status !== 403) {
      throw await readError(response);
    }
    clearTokens();
    return null;
  });

const request = async (path: string, init: RequestInit = {}) => {
  const tokens = readTokens();
  let response = await send(path, init, tokens?.accessToken);
  if (response.status === 401 && tokens) {
    const token = await refresh(tokens.accessToken);
    if (token) response = await send(path, init, token);
    if (!token || response.status === 401) {
      clearTokens();
      onSignedOut();
    }
  }
  if (!response.ok) throw await readError(response);
  return response;
};

type Params = Record<string, string | number | boolean | undefined | null>;
export const withParams = (path: string, params: Params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const text = query.toString();
  return text ? `${path}?${text}` : path;
};

const withBody =
  (method: string) =>
  async <T>(path: string, body?: unknown): Promise<T> => {
    const response = await request(path, {
      method,
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    return (await response.json()) as T;
  };

export const api = {
  get: async <T>(path: string, params?: Params) =>
    (await (await request(withParams(path, params))).json()) as T,
  post: withBody("POST"),
  put: withBody("PUT"),
  patch: withBody("PATCH"),
  delete: withBody("DELETE"),
  blob: async (path: string) => (await request(path)).blob(),
  upload: async (file: File) => {
    const form = new FormData();
    form.append("image", file);
    const response = await request("/images", { method: "POST", body: form });
    return (await response.json()) as { imageId: string; url: string };
  },
};

// Signs this device out even when the server can't be reached.
export const endSession = async () => {
  const tokens = readTokens();
  clearTokens();
  if (!tokens) return;
  await send("/auth/logout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: tokens.refreshToken }),
  }).catch(() => {});
};

export const imageUrl = (imageId: string) => `${BASE}/images/${imageId}`;

// Saves one of the server's Excel or PDF files.
export const downloadFile = async (path: string, params?: Params) => {
  const file = await request(withParams(path, params));
  const name = /filename="?([^";]+)/.exec(
    file.headers.get("Content-Disposition") ?? "",
  )?.[1];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await file.blob());
  link.download =
    name ??
    `royal-rent-${path
      .split("/")
      .pop()
      ?.replace(/^.*?\./, "file.")}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
};
