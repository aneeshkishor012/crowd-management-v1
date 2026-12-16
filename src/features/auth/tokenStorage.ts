/*
 * Session token persistence.
 *
 * The JWT is kept in sessionStorage so a page refresh does not log the
 * user out, while closing the tab clears it. Every access is wrapped in
 * try/catch because storage can be unavailable (private mode, blocked
 * site data). The token is never logged.
 */

const TOKEN_STORAGE_KEY = "crowd-management-token";

export interface StoredSession {
  token: string | null;
  expired: boolean;
}

function decodeJwtPayload(
  token: string,
): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [headerPart, payloadPart, signaturePart] = parts;
    const base64UrlPattern = /^[A-Za-z0-9_-]*$/;

    if (
      !headerPart ||
      !payloadPart ||
      !base64UrlPattern.test(headerPart) ||
      !base64UrlPattern.test(payloadPart) ||
      !base64UrlPattern.test(signaturePart)
    ) {
      return null;
    }

    const decodePart = (part: string): unknown => {
      const base64 = part
        .replace(/-/g, "+")
        .replace(/_/g, "/")
        .padEnd(Math.ceil(part.length / 4) * 4, "=");
      const binary = atob(base64);
      const bytes = Uint8Array.from(
        binary,
        (character) => character.charCodeAt(0),
      );

      return JSON.parse(new TextDecoder().decode(bytes));
    };

    const header: unknown = decodePart(headerPart);
    const payload: unknown = decodePart(payloadPart);

    if (
      typeof header !== "object" ||
      header === null ||
      Array.isArray(header) ||
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload)
    ) {
      return null;
    }

    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

/*
 * Read the `exp` claim (epoch seconds) from a JWT without
 * verifying it. This is only used to avoid restoring or keeping an
 * obviously expired token; the server remains the authority.
 */
export function getTokenExpiryMs(token: string): number | null {
  const payload = decodeJwtPayload(token);
  const expiry = payload?.exp;

  return typeof expiry === "number" && Number.isFinite(expiry)
    ? expiry * 1000
    : null;
}

export function isTokenExpired(token: string): boolean {
  const expiry = getTokenExpiryMs(token);

  return expiry !== null && expiry <= Date.now();
}

export function readStoredSession(): StoredSession {
  try {
    const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);

    if (!token) return { token: null, expired: false };

    const payload = decodeJwtPayload(token);
    const expiry = payload?.exp;
    const invalidExpiry =
      payload !== null &&
      expiry !== undefined &&
      (typeof expiry !== "number" || !Number.isFinite(expiry));

    if (!payload || invalidExpiry || isTokenExpired(token)) {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      return { token: null, expired: true };
    }

    return { token, expired: false };
  } catch {
    return { token: null, expired: false };
  }
}

export function writeStoredToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // The session still works in memory when storage is unavailable.
  }
}
