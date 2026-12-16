export interface EntryExitRecord {
  personId: string;
  personName: string;
  gender: string | null;
  zoneId: string;
  zoneName: string;
  severity: string | null;
  entryUtc: number;
  entryLocal: string;
  exitUtc: number | null;
  exitLocal: string | null;
  dwellMinutes: number | null;
}

export interface EntryExitRequest {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  pageSize: number;
  /** One-based page number required by the entry-exit API (first page = 1). */
  pageNumber: number;
}

export interface EntryExitResponse {
  siteId: string;
  totalRecords: number;
  totalPages: number;
  pageNumber: number;
  pageSize: number;
  records: EntryExitRecord[];
}

function getApiBaseUrl(): string {
  const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL;
  return (configuredBaseUrl ?? "").replace(/\/$/, "");
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();

    if (
      typeof body === "object" &&
      body !== null &&
      "errorMessage" in body &&
      typeof body.errorMessage === "string"
    ) {
      return body.errorMessage;
    }

    if (
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof body.message === "string"
    ) {
      return body.message;
    }
  } catch {
    // The server may return an empty or non-JSON error response.
  }

  return `Entry-exit request failed (${response.status}).`;
}

export async function fetchEntryExitRecords(
  token: string,
  request: EntryExitRequest,
  signal?: AbortSignal,
): Promise<EntryExitResponse> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/analytics/entry-exit`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(request),
      signal,
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const payload: unknown = await response.json();

  if (
    typeof payload !== "object" ||
    payload === null ||
    !Array.isArray((payload as EntryExitResponse).records)
  ) {
    throw new Error("The entry-exit API returned an unexpected response.");
  }

  return payload as EntryExitResponse;
}
