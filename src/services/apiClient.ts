
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

type ApiRequestOptions = {
  method?: "GET" | "POST";
  token?: string;
  body?: unknown;
  signal?: AbortSignal;
};

/*
 * Thrown when the backend rejects the session token (HTTP 401).
 */
export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedError";
  }
}

/*
 * The auth layer registers a handler here so any 401 from a protected
 * endpoint ends the session and returns the user to the login page.
 */
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(
  handler: (() => void) | null,
): void {
  unauthorizedHandler = handler;
}

/*
 * The backend uses two error body shapes:
 *   { "errorMessage": "..." }  (login, sites, admin endpoints)
 *   { "message": "..." }       (missing / invalid Authorization header)
 */
export function extractErrorMessage(
  payload: unknown,
  fallback: string,
): string {
  if (typeof payload === "object" && payload !== null) {
    const record = payload as Record<string, unknown>;

    if (
      typeof record.errorMessage === "string" &&
      record.errorMessage.trim()
    ) {
      return record.errorMessage;
    }

    if (
      typeof record.message === "string" &&
      record.message.trim()
    ) {
      return record.message;
    }
  }

  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("API base URL is not configured.");
  }

  const headers = new Headers({
    Accept: "application/json",
  });

  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  let body: string | undefined;

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body,
    signal: options.signal,
  });

  const responseText = await response.text();

  let payload: unknown = null;

  if (responseText.trim()) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errorMessage = extractErrorMessage(
      payload,
      `Request failed with status ${response.status}.`,
    );

    if (response.status === 401 && options.token) {
      unauthorizedHandler?.();
      throw new UnauthorizedError(errorMessage);
    }

    throw new Error(errorMessage);
  }

  return payload as T;
}
