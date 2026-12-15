
import type {
  LoginCredentials,
  LoginResponse,
} from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

/*
 * Validate an unknown JSON response before reading its properties.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/*
 * Authenticate a user using the backend login API.
 */
export async function authenticateUser(
  credentials: LoginCredentials
): Promise<LoginResponse> {

  if (!API_BASE_URL) {
    throw new Error("API base URL is not configured.");
  }

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/api/auth/login`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password,
        }),
      }
    );
  } catch {
    throw new Error(
      "Unable to connect to the authentication service. Check network access and API availability."
    );
  }

  const responseBody: unknown = await response
    .json()
    .catch(() => null);

  /*
   * Handle unsuccessful HTTP responses.
   */
  if (!response.ok) {
    const errorMessage =
      isRecord(responseBody) &&
      typeof responseBody.errorMessage === "string"
        ? responseBody.errorMessage
        : `Login failed (HTTP ${response.status}).`;

    throw new Error(errorMessage);
  }

  /*
   * Validate the successful response.
   */
  if (
    !isRecord(responseBody) ||
    typeof responseBody.token !== "string" ||
    responseBody.token.length === 0
  ) {
    throw new Error(
      "Authentication response did not contain a valid token."
    );
  }

  return {
    token: responseBody.token,
  };
}
