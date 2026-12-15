
import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { useSites } from "../sites/contexts/SitesContext";

import { getTodayUtcRange } from "../dashboard/utils/dateRange";
import { fetchEntryExitRecords } from "../dashboard/services/entryExitService";

import type {
  EntryExitRecord,
  EntryExitResponse,
} from "../dashboard/types/entryExit";

// Exactly 11 visitor records per backend page.
const PAGE_SIZE = 11;

type PaginationItem = number | "ellipsis";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "?"
  );
}

function formatGender(gender: string): string {
  const normalized = gender.trim().toLowerCase();

  if (normalized === "male") return "Male";
  if (normalized === "female") return "Female";

  return "--";
}

function formatLocalTime(value: string | null): string {
  if (!value) return "--";

  const match = value.match(/(\d{1,2}):(\d{2})/);

  if (!match) return value;

  const hour = Number(match[1]);
  const minute = match[2];

  const displayHour = hour % 12 || 12;
  const period = hour >= 12 ? "PM" : "AM";

  return `${String(displayHour).padStart(2, "0")}:${minute} ${period}`;
}

function formatDwellTime(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes)) {
    return "--";
  }

  const totalMinutes = Math.max(0, Math.round(minutes));

  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(
    remainingMinutes,
  ).padStart(2, "0")}`;
}

function hasExited(record: EntryExitRecord): boolean {
  return (
    record.exitUtc !== null &&
    record.exitUtc !== 0 &&
    Boolean(record.exitLocal)
  );
}

const AVATAR_BACKGROUNDS = [
  "bg-[#E6F0ED] text-[#527D74]",
  "bg-[#E8EBF4] text-[#64719A]",
  "bg-[#F3EAE5] text-[#A47761]",
  "bg-[#E9EDF1] text-[#617687]",
  "bg-[#F0EBF4] text-[#837198]",
  "bg-[#E8F0F0] text-[#5D8787]",
];

function VisitorAvatar({ name }: { name: string }) {
  const initials = getInitials(name);

  const colorIndex =
    Array.from(name).reduce(
      (total, character) => total + character.charCodeAt(0),
      0,
    ) % AVATAR_BACKGROUNDS.length;

  return (
    <div
      className={`flex size-[30px] shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${AVATAR_BACKGROUNDS[colorIndex]}`}
      aria-label={`Avatar for ${name}`}
    >
      {initials}
    </div>
  );
}

function VisitorRow({
  record,
}: {
  record: EntryExitRecord;
}) {
  const exited = hasExited(record);

  return (
    <tr className="h-[54px] border-b border-[#E7E7E7] last:border-b-0 transition-colors hover:bg-[#F9FAFA] dark:border-app-border dark:hover:bg-app-surface-muted">

      {/* Visitor name */}
      <td className="px-6 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <VisitorAvatar name={record.personName} />

          <span className="truncate text-[14px] font-normal text-[#747474] dark:text-app-text-muted">
            {record.personName}
          </span>
        </div>
      </td>

      {/* Gender */}
      <td className="px-6 py-2">
        <span className="text-[14px] text-[#747474] dark:text-app-text-muted">
          {formatGender(record.gender)}
        </span>
      </td>

      {/* Entry */}
      <td className="whitespace-nowrap px-6 py-2">
        <span className="text-[14px] text-[#747474] dark:text-app-text-muted">
          {formatLocalTime(record.entryLocal)}
        </span>
      </td>

      {/* Exit */}
      <td className="whitespace-nowrap px-6 py-2">
        <span className="text-[14px] text-[#747474] dark:text-app-text-muted">
          {exited
            ? formatLocalTime(record.exitLocal)
            : "--"}
        </span>
      </td>

      {/* Dwell time */}
      <td className="whitespace-nowrap px-6 py-2">
        <span className="text-[14px] text-[#747474] dark:text-app-text-muted">
          {exited
            ? formatDwellTime(record.dwellMinutes)
            : "--"}
        </span>
      </td>

    </tr>
  );
}

function getPaginationItems(
  currentPage: number,
  totalPages: number,
): PaginationItem[] {
  if (totalPages <= 5) {
    return Array.from(
      { length: totalPages },
      (_, index) => index + 1,
    );
  }

  if (currentPage <= 3) {
    return [1, 2, 3, "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis",
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis",
    totalPages,
  ];
}

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const items = getPaginationItems(currentPage, totalPages);

  return (
    <nav
      aria-label="Visitor records pagination"
      className="flex items-center justify-center gap-3"
    >

      {/* Previous page */}
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        aria-label="Previous page"
        className="flex size-8 items-center justify-center rounded-md text-app-text transition hover:bg-app-surface-muted disabled:cursor-not-allowed disabled:opacity-30"
      >
        <ChevronLeft size={19} strokeWidth={1.8} />
      </button>

      {/* Page numbers */}
      {items.map((item, index) => {
        if (item === "ellipsis") {
          return (
            <span
              key={`ellipsis-${index}`}
              className="flex size-[27px] items-center justify-center rounded-md border border-app-border text-sm text-app-text"
            >
              ...
            </span>
          );
        }

        const isActive = item === currentPage;

        return (
          <button
            key={item}
            type="button"
            aria-current={isActive ? "page" : undefined}
            aria-label={`Page ${item}`}
            onClick={() => onPageChange(item)}
            className={`relative flex size-8 items-center justify-center text-[14px] transition-colors ${
              isActive
                ? "font-semibold text-app-text"
                : "text-app-text hover:bg-app-surface-muted"
            }`}
          >
            {item}

            {isActive && (
              <span className="absolute bottom-0 left-1/2 h-[3px] w-[19px] -translate-x-1/2 rounded-full bg-app-primary" />
            )}
          </button>
        );
      })}

      {/* Next page */}
      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        aria-label="Next page"
        className="flex size-8 items-center justify-center rounded-md text-app-text transition hover:bg-app-surface-muted disabled:cursor-not-allowed disabled:opacity-30"
      >
        <ChevronRight size={19} strokeWidth={1.8} />
      </button>

    </nav>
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

  // Keep pagination associated with its selected site.
  const [pagination, setPagination] = useState({
    siteId: null as string | null,
    pageNumber: 1,
  });

  const pageNumber =
    pagination.siteId === selectedSiteId
      ? pagination.pageNumber
      : 1;

  const [response, setResponse] =
    useState<EntryExitResponse | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch the selected page from the backend.
  useEffect(() => {
    if (
      !isAuthenticated ||
      !token ||
      !selectedSiteId ||
      !selectedTimeZone
    ) {
      setResponse(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();

    const loadEntries = async () => {
      setIsLoading(true);
      setError(null);
      setResponse(null);

      try {
        const { fromUtc, toUtc } = getTodayUtcRange(
          selectedTimeZone,
        );

        const result = await fetchEntryExitRecords(
          token,
          {
            siteId: selectedSiteId,
            fromUtc,
            toUtc,
            pageSize: PAGE_SIZE,
            pageNumber,
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setResponse(result);
      } catch (requestError: unknown) {
        if (controller.signal.aborted) return;

        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load visitor records.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadEntries();

    return () => controller.abort();
  }, [
    token,
    isAuthenticated,
    selectedSiteId,
    selectedTimeZone,
    pageNumber,
    refreshKey,
  ]);

  const handlePageChange = (nextPage: number) => {
    if (
      !selectedSiteId ||
      nextPage < 1 ||
      nextPage > (response?.totalPages ?? 0)
    ) {
      return;
    }

    setPagination({
      siteId: selectedSiteId,
      pageNumber: nextPage,
    });
  };

  const handleRetry = () => {
    setRefreshKey((current) => current + 1);
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">

      {/* Fixed page heading */}
      <section className="mb-4 flex min-h-[50px] shrink-0 items-center justify-between gap-4">

        <h1 className="text-[21px] font-semibold text-app-text">
          Overview
        </h1>

        <div className="flex h-[44px] w-[220px] shrink-0 items-center gap-3 rounded-md border border-[#DCDCDC] bg-app-surface px-4 text-[14px] text-app-text dark:border-app-border">
          <CalendarDays
            size={19}
            strokeWidth={1.6}
            className="text-app-text"
          />
          <span>Today</span>
        </div>

      </section>

      {/* Site loading */}
      {isLoadingSites && (
        <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border border-app-border bg-app-surface text-sm text-app-text-muted">
          Loading available sites...
        </div>
      )}

      {/* Site error */}
      {siteError && (
        <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border border-app-border bg-app-surface p-6 text-sm text-app-danger">
          {siteError}
        </div>
      )}

      {/* No selected site */}
      {!isLoadingSites && !siteError && !selectedSite && (
        <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border border-app-border bg-app-surface p-6 text-sm text-app-text-muted">
          Select a site from the header to view visitor records.
        </div>
      )}

      {selectedSite && (
        <>

          {/* Main table card fills the remaining viewport height */}
          <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[9px] border border-[#DADADA] bg-app-surface dark:border-app-border">

            {/* Scrollable table region */}
            <div
              className="min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain"
              aria-label="Visitor records"
            >

              {isLoading ? (
                <div className="flex min-h-full items-center justify-center gap-3">
                  <RefreshCw
                    size={22}
                    className="animate-spin text-app-primary"
                  />

                  <p className="text-sm text-app-text-muted">
                    Loading visitor records...
                  </p>
                </div>
              ) : error ? (
                <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6">
                  <p className="text-sm text-app-danger">
                    {error}
                  </p>

                  <button
                    type="button"
                    onClick={handleRetry}
                    className="flex items-center gap-2 rounded-md bg-app-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-app-primary-hover"
                  >
                    <RefreshCw size={15} />
                    Retry
                  </button>
                </div>
              ) : response && response.records.length > 0 ? (

                <table className="w-full min-w-[760px] table-fixed border-collapse text-left">

                  <colgroup>
                    <col className="w-[20%]" />
                    <col className="w-[20%]" />
                    <col className="w-[20%]" />
                    <col className="w-[20%]" />
                    <col className="w-[20%]" />
                  </colgroup>

                  {/* Sticky table header */}
                  <thead className="sticky top-0 z-10 bg-[#E7E7E7] dark:bg-[#1A2D45]">
                    <tr className="h-[58px]">

                      <th className="px-6 text-[14px] font-semibold text-[#202020] dark:text-app-text">
                        Name
                      </th>

                      <th className="px-6 text-[14px] font-semibold text-[#202020] dark:text-app-text">
                        Sex
                      </th>

                      <th className="px-6 text-[14px] font-semibold text-[#202020] dark:text-app-text">
                        Entry
                      </th>

                      <th className="px-6 text-[14px] font-semibold text-[#202020] dark:text-app-text">
                        Exit
                      </th>

                      <th className="px-6 text-[14px] font-semibold text-[#202020] dark:text-app-text">
                        Dwell Time
                      </th>

                    </tr>
                  </thead>

                  <tbody>
                    {response.records.map((record) => (
                      <VisitorRow
                        key={`${record.personId}-${record.entryUtc}`}
                        record={record}
                      />
                    ))}
                  </tbody>

                </table>

              ) : (
                <div className="flex min-h-full items-center justify-center p-6 text-sm text-app-text-muted">
                  No visitor records found for today.
                </div>
              )}

            </div>

            {/* Fixed pagination footer */}
            <div className="flex h-[58px] min-h-[58px] shrink-0 items-center justify-center border-t border-app-border bg-app-surface px-4">

              {!isLoading && !error && response && (
                <Pagination
                  currentPage={response.pageNumber}
                  totalPages={response.totalPages}
                  onPageChange={handlePageChange}
                />
              )}

            </div>

          </section>
        </>
      )}

    </div>
  );
}
