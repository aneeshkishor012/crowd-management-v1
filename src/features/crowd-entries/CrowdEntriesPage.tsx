import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import { useAuth } from "../../contexts/useAuth";
import { useSites } from "../sites/contexts/useSites";
import { getTodayUtcRange } from "../dashboard/utils/dateRange";

import {
  fetchEntryExitRecords,
  type EntryExitRecord,
  type EntryExitResponse,
} from "./services/crowdEntriesService";

const PAGE_SIZE = 11;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "—";
  return parts.length === 1
    ? parts[0].slice(0, 1).toUpperCase()
    : `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatGender(gender: string | null): string {
  if (!gender) return "—";
  return gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase();
}

/**
 * entryLocal/exitLocal are already calculated by the backend for the selected
 * site's timezone. Extracting the clock portion avoids converting them again
 * using the browser's timezone.
 */
function formatLocalTime(value: string | null): string {
  if (!value) return "—";

  const trimmed = value.trim();
  const match = trimmed.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);

  if (!match) return trimmed || "—";

  let hours = Number(match[1]);
  const minutes = match[2];
  const period = match[3]?.toUpperCase();

  if (period) {
    return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
  }

  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, "0")}:${minutes} ${suffix}`;
}

function formatDwellTime(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";

  const minutes = Math.max(0, value);
  if (minutes < 60) return `${Math.round(minutes)} min`;

  const wholeHours = Math.floor(minutes / 60);
  const remainingMinutes = Math.round(minutes % 60);
  return remainingMinutes === 0
    ? `${wholeHours} hr`
    : `${wholeHours}h ${remainingMinutes}m`;
}

function getPageItems(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index);
  }

  if (currentPage <= 2) return [0, 1, 2, "ellipsis", totalPages - 1];
  if (currentPage >= totalPages - 3) {
    return [0, "ellipsis", totalPages - 3, totalPages - 2, totalPages - 1];
  }

  return [0, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", totalPages - 1];
}

function getErrorMessage(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : "Unable to load visitor records.";
}

function VisitorRow({ record }: { record: EntryExitRecord }) {
  const displayName = record.personName?.trim() || "—";

  return (
    <tr className="h-[49px] border-b border-[rgba(26,26,26,0.1)] bg-white last:border-b-0">
      <td className="h-[49px] w-1/5 px-3 pl-6">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-[25px] w-[25px] shrink-0 items-center justify-center rounded-full bg-[#D9D9D9] text-[10px] font-medium text-[#55555F]"
          >
            {getInitials(displayName)}
          </span>
          <span className="truncate font-['IBM_Plex_Sans'] text-[14px] font-normal leading-[14px] tracking-[0.1px] text-[#696974]">
            {displayName}
          </span>
        </div>
      </td>
      <td className="h-[49px] w-1/5 px-3">
        <span className="font-['IBM_Plex_Sans'] text-[14px] font-normal leading-[14px] tracking-[0.1px] text-[#696974]">
          {formatGender(record.gender)}
        </span>
      </td>
      <td className="h-[49px] w-1/5 px-3">
        <span className="font-['IBM_Plex_Sans'] text-[14px] font-normal leading-[14px] tracking-[0.1px] text-[#696974]">
          {formatLocalTime(record.entryLocal)}
        </span>
      </td>
      <td className="h-[49px] w-1/5 px-3">
        <span className="font-['IBM_Plex_Sans'] text-[14px] font-normal leading-[14px] tracking-[0.1px] text-[#696974]">
          {formatLocalTime(record.exitLocal)}
        </span>
      </td>
      <td className="h-[49px] w-1/5 px-3">
        <span className="font-['IBM_Plex_Sans'] text-[14px] font-normal leading-[14px] tracking-[0.1px] text-[#696974]">
          {formatDwellTime(record.dwellMinutes)}
        </span>
      </td>
    </tr>
  );
}

export default function CrowdEntriesPage() {
  const { token, isAuthenticated } = useAuth();
  const {
    selectedSite,
    isLoading: isLoadingSites,
    error: siteError,
  } = useSites();

  const selectedSiteId = selectedSite?.siteId ?? null;
  const selectedTimeZone = selectedSite?.timezone ?? null;

  // The UI uses zero-based indexes; the entry-exit API expects pageNumber to start at 1.
  const [pageNumber, setPageNumber] = useState(0);
  const [data, setData] = useState<EntryExitResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPageNumber(0);
  }, [selectedSiteId]);

  useEffect(() => {
    if (!isAuthenticated || !token || !selectedSiteId || !selectedTimeZone) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    // Capture the narrowed values before entering the async closure.
    // TypeScript otherwise widens the outer variables back to nullable types.
    const authToken: string = token;
    const siteId: string = selectedSiteId;
    const timeZone: string = selectedTimeZone;

    const controller = new AbortController();

    async function loadRecords() {
      setLoading(true);
      setError(null);

      try {
        const todayRange = getTodayUtcRange(timeZone);
        const result = await fetchEntryExitRecords(
          authToken,
          {
            siteId,
            ...todayRange,
            pageSize: PAGE_SIZE,
            pageNumber: pageNumber + 1,
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;
        setData(result);
      } catch (reason: unknown) {
        if (controller.signal.aborted) return;
        setData(null);
        setError(getErrorMessage(reason));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadRecords();
    return () => controller.abort();
  }, [isAuthenticated, token, selectedSiteId, selectedTimeZone, pageNumber]);

  const totalPages = Math.max(0, data?.totalPages ?? 0);
  const currentPage = Math.min(pageNumber, Math.max(0, totalPages - 1));
  const pageItems = useMemo(
    () => getPageItems(currentPage, totalPages),
    [currentPage, totalPages],
  );

  function goToPage(nextPage: number) {
    if (nextPage < 0 || nextPage >= totalPages || nextPage === pageNumber) return;
    setPageNumber(nextPage);
  }

  const tableMessage = useMemo(() => {
    if (isLoadingSites) return "Loading sites…";
    if (!selectedSiteId) return "Select a site to view visitor records.";
    if (loading) return "Loading visitor records…";
    if (error) return error;
    if (siteError) return siteError;
    if (!data || data.records.length === 0) return "No visitor records found for today.";
    return null;
  }, [isLoadingSites, selectedSiteId, loading, error, siteError, data]);

  return (
    <section className="flex h-full min-h-0 w-full flex-col gap-3 bg-[#F7F8FA] font-['IBM_Plex_Sans'] text-[#1D1D1B]">
      {/* Page title and date control */}
      <div className="flex h-11 min-h-11 w-full items-center justify-between gap-3">
        <h1 className="text-[20px] font-medium leading-5 tracking-[0.02em] text-[#1D1D1B]">
          Crowd Entries
        </h1>

        <div
          aria-label="Date range: Today"
          className="flex h-10 w-[200px] shrink-0 items-center gap-2 rounded-[4px] border border-[#D2D4D9] bg-white px-4"
        >
          <CalendarDays className="h-5 w-5 shrink-0 text-[#1E1E1F]" strokeWidth={1.7} />
          <span className="text-[16px] font-normal leading-6 text-[#1E1E1F]">Today</span>
        </div>
      </div>

      {/* Table and pagination are separate so the footer remains visible. */}
      <div className="flex min-h-0 w-full flex-1 flex-col gap-4">
        <div className="flex h-[593px] min-h-0 w-full flex-col overflow-hidden rounded-lg border border-[rgba(26,26,26,0.1)] bg-white">
          <div className="min-h-0 flex-1 overflow-auto">
            <table className="h-full w-full min-w-[900px] table-fixed border-collapse">
              <thead className="sticky top-0 z-10 h-[54px] bg-[#E8E8E8]">
                <tr className="h-[54px]">
                  <th className="h-[54px] w-1/5 px-3 pl-6 text-left align-middle text-[14px] font-semibold leading-[14px] tracking-[0.1px] text-[#0D0D0D]">
                    Name
                  </th>
                  <th className="h-[54px] w-1/5 px-3 text-left align-middle text-[14px] font-semibold leading-[14px] tracking-[0.1px] text-[#0D0D0D]">
                    Sex
                  </th>
                  <th className="h-[54px] w-1/5 px-3 text-left align-middle text-[14px] font-semibold leading-[14px] tracking-[0.1px] text-[#0D0D0D]">
                    Entry
                  </th>
                  <th className="h-[54px] w-1/5 px-3 text-left align-middle text-[14px] font-semibold leading-[14px] tracking-[0.1px] text-[#0D0D0D]">
                    Exit
                  </th>
                  <th className="h-[54px] w-1/5 px-3 text-left align-middle text-[14px] font-semibold leading-[14px] tracking-[0.1px] text-[#0D0D0D]">
                    Dwell Time
                  </th>
                </tr>
              </thead>
              <tbody>
                {!tableMessage && data?.records.map((record) => (
                  <VisitorRow
                    key={`${record.personId}-${record.entryUtc}`}
                    record={record}
                  />
                ))}

                {tableMessage && (
                  <tr className="h-[120px] bg-white">
                    <td
                      colSpan={5}
                      className={`px-6 text-center text-sm ${error || siteError ? "text-red-600" : "text-[#696974]"}`}
                    >
                      {tableMessage}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <nav
          aria-label="Visitor records pagination"
          className="flex h-6 min-h-6 w-full items-start justify-center gap-2"
        >
          <button
            type="button"
            aria-label="Previous page"
            disabled={currentPage <= 0 || loading || totalPages === 0}
            onClick={() => goToPage(currentPage - 1)}
            className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[#161616] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.7} />
          </button>

          {pageItems.map((item, index) =>
            item === "ellipsis" ? (
              <span
                key={`ellipsis-${index}`}
                className="flex h-6 w-6 items-center justify-center text-[14px] leading-5 text-[#161616]"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-label={`Page ${item + 1}`}
                aria-current={item === currentPage ? "page" : undefined}
                disabled={loading}
                onClick={() => goToPage(item)}
                className={`relative flex h-6 min-h-6 w-6 min-w-6 items-center justify-center rounded-[4px] px-1 text-[14px] font-normal leading-5 text-[#161616] transition-colors disabled:cursor-wait ${
                  item === currentPage
                    ? "after:absolute after:bottom-[2px] after:left-1/2 after:h-[3px] after:w-4 after:-translate-x-1/2 after:rounded-full after:bg-[#009490]"
                    : "hover:bg-black/5"
                }`}
              >
                {item + 1}
              </button>
            ),
          )}

          <button
            type="button"
            aria-label="Next page"
            disabled={currentPage >= totalPages - 1 || loading || totalPages === 0}
            onClick={() => goToPage(currentPage + 1)}
            className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[#161616] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.7} />
          </button>
        </nav>
      </div>
    </section>
  );
}
