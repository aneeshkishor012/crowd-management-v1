import { useEffect, useState } from "react";
import {
  Activity,
  CalendarDays,
  Clock3,
  Users,
} from "lucide-react";

import { useAuth } from "../../../contexts/useAuth";
import { useLiveOccupancy } from "../../realtime/useLiveOccupancy";
import { useSocketStatus } from "../../realtime/useSocket";
import { useSites } from "../../sites/contexts/useSites";

import MetricCard from "../components/MetricCard";
import OccupancyChart from "../components/OccupancyChart";
import DemographicsChart from "../components/DemographicsChart";
import DemographicsDonutChart from "../components/DemographicsDonutChart";

import {
  fetchDemographics,
  fetchDwell,
  fetchFootfall,
  fetchOccupancy,
} from "../services/analyticsService";

import {
  getTodayUtcRange,
  getYesterdayUtcRange,
} from "../utils/dateRange";
import { compareValues, formatComparison } from "../utils/comparison";

import type {
  DemographicsResponse,
  DwellResponse,
  FootfallResponse,
  OccupancyResponse,
} from "../types/analytics";

interface DashboardData {
  siteId: string | null;
  footfall: FootfallResponse | null;
  dwell: DwellResponse | null;
  yesterdayFootfall: FootfallResponse | null;
  yesterdayDwell: DwellResponse | null;
  occupancy: OccupancyResponse | null;
  demographics: DemographicsResponse | null;
}

interface DashboardErrors {
  footfall: string | null;
  dwell: string | null;
  occupancy: string | null;
  demographics: string | null;
}

const EMPTY_DATA: DashboardData = {
  siteId: null,
  footfall: null,
  dwell: null,
  yesterdayFootfall: null,
  yesterdayDwell: null,
  occupancy: null,
  demographics: null,
};

const EMPTY_ERRORS: DashboardErrors = {
  footfall: null,
  dwell: null,
  occupancy: null,
  demographics: null,
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

// The dashboard reference presents dwell time in MM:SS format.
function formatDwellTime(minutesValue: number): string {
  const totalSeconds = Math.max(0, Math.round(minutesValue * 60));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getErrorMessage(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

export default function OverviewPage() {
  const { token, isAuthenticated } = useAuth();

  const {
    selectedSite,
    isLoading: isLoadingSites,
    error: siteError,
  } = useSites();

  const selectedSiteId = selectedSite?.siteId ?? null;
  const selectedTimeZone = selectedSite?.timezone ?? null;

  const [loadedData, setData] = useState<DashboardData>(EMPTY_DATA);
  const [loadedErrors, setErrors] = useState<DashboardErrors>(EMPTY_ERRORS);

  // Never display analytics belonging to a previously selected site.
  const isCurrentSite =
    selectedSiteId !== null && loadedData.siteId === selectedSiteId;

  const data = isCurrentSite ? loadedData : EMPTY_DATA;
  const errors = isCurrentSite ? loadedErrors : EMPTY_ERRORS;

  const liveOccupancy = useLiveOccupancy(selectedSiteId);
  const socketStatus = useSocketStatus();

  const [requestLoading, setLoading] = useState(false);
  const loading =
    requestLoading || (selectedSiteId !== null && !isCurrentSite);

  useEffect(() => {
    if (
      !isAuthenticated ||
      !token ||
      !selectedSiteId ||
      !selectedTimeZone
    ) {
      return;
    }

    const controller = new AbortController();

    const loadAnalytics = async () => {
      setData(EMPTY_DATA);
      setErrors(EMPTY_ERRORS);
      setLoading(true);

      try {
        const todayRange = getTodayUtcRange(selectedTimeZone);
        const request = {
          siteId: selectedSiteId,
          ...todayRange,
        };

        // Compare today's values with yesterday at the same elapsed time.
        const yesterdayRequest = {
          siteId: selectedSiteId,
          ...getYesterdayUtcRange(selectedTimeZone),
        };

        const [
          footfallResult,
          dwellResult,
          occupancyResult,
          demographicsResult,
          yesterdayFootfallResult,
          yesterdayDwellResult,
        ] = await Promise.allSettled([
          fetchFootfall(token, request, controller.signal),
          fetchDwell(token, request, controller.signal),
          fetchOccupancy(token, request, controller.signal),
          fetchDemographics(token, request, controller.signal),
          fetchFootfall(token, yesterdayRequest, controller.signal),
          fetchDwell(token, yesterdayRequest, controller.signal),
        ] as const);

        if (controller.signal.aborted) return;

        setData({
          siteId: selectedSiteId,
          footfall:
            footfallResult.status === "fulfilled"
              ? footfallResult.value
              : null,
          dwell:
            dwellResult.status === "fulfilled"
              ? dwellResult.value
              : null,
          occupancy:
            occupancyResult.status === "fulfilled"
              ? occupancyResult.value
              : null,
          demographics:
            demographicsResult.status === "fulfilled"
              ? demographicsResult.value
              : null,
          yesterdayFootfall:
            yesterdayFootfallResult.status === "fulfilled"
              ? yesterdayFootfallResult.value
              : null,
          yesterdayDwell:
            yesterdayDwellResult.status === "fulfilled"
              ? yesterdayDwellResult.value
              : null,
        });

        setErrors({
          footfall:
            footfallResult.status === "rejected"
              ? getErrorMessage(footfallResult.reason, "Footfall request failed.")
              : null,
          dwell:
            dwellResult.status === "rejected"
              ? getErrorMessage(dwellResult.reason, "Dwell request failed.")
              : null,
          occupancy:
            occupancyResult.status === "rejected"
              ? getErrorMessage(occupancyResult.reason, "Occupancy request failed.")
              : null,
          demographics:
            demographicsResult.status === "rejected"
              ? getErrorMessage(demographicsResult.reason, "Demographics request failed.")
              : null,
        });
      } catch (requestError: unknown) {
        if (controller.signal.aborted) return;

        const message = getErrorMessage(
          requestError,
          "Unable to load dashboard data.",
        );

        setData({ ...EMPTY_DATA, siteId: selectedSiteId });
        setErrors({
          footfall: message,
          dwell: message,
          occupancy: message,
          demographics: message,
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadAnalytics();

    return () => controller.abort();
  }, [token, isAuthenticated, selectedSiteId, selectedTimeZone]);

  const footfallValue = data.footfall
    ? formatNumber(data.footfall.footfall)
    : "—";

  const dwellValue = data.dwell
    ? formatDwellTime(data.dwell.avgDwellMinutes)
    : "—";

  const footfallComparison = compareValues(
    data.footfall?.footfall,
    data.yesterdayFootfall?.footfall,
  );

  const dwellComparison = compareValues(
    data.dwell?.avgDwellMinutes,
    data.yesterdayDwell?.avgDwellMinutes,
  );

  // REST fallback is explicitly labelled as an hourly average; it is not a live socket value.
  const latestBucket = data.occupancy?.buckets.at(-1) ?? null;

  let liveValue = "—";
  let liveDescription = "Waiting for live occupancy event";

  if (socketStatus === "connecting") {
    liveDescription = "Connecting to live feed...";
  } else if (socketStatus === "reconnecting") {
    liveDescription = "Reconnecting to live feed...";
  } else if (socketStatus === "error") {
    liveDescription = "Live feed connection error";
  } else if (socketStatus === "disconnected") {
    liveDescription = "Live feed disconnected";
  } else if (socketStatus === "not-configured") {
    liveDescription = "Live feed not configured";
  }

  if (liveOccupancy.count !== null) {
    liveValue = formatNumber(liveOccupancy.count);
    liveDescription = liveOccupancy.updatedAt
      ? `Live · updated ${new Date(liveOccupancy.updatedAt).toLocaleTimeString()}`
      : "Live";
  } else if (latestBucket) {
    liveValue = formatNumber(Math.round(latestBucket.avg));
    liveDescription =
      socketStatus === "connected"
        ? "Latest hourly average · waiting for live event"
        : `Latest hourly average · ${liveDescription.toLowerCase()}`;
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      {/* The Overview route owns its scroll area; AppShell stays fixed. */}
      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain bg-[#F7F8FA] pr-1 dark:bg-app-bg">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-3 pb-6">

          {/* Page title and date field */}
          <section className="flex min-h-[44px] shrink-0 flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[20px] font-medium leading-5 tracking-[0.02em] text-[#1D1D1B] dark:text-app-text">
                Overview
              </h1>

              {isLoadingSites && (
                <p className="mt-1 text-xs text-app-text-muted">
                  Loading available sites...
                </p>
              )}

              {siteError && (
                <p className="mt-1 text-xs text-app-danger">
                  Unable to load sites: {siteError}
                </p>
              )}
            </div>

            <div className="flex h-10 w-[200px] shrink-0 items-center gap-3 rounded-[4px] border border-[#D2D4D9] bg-white px-4 text-[16px] text-[#1E1E1F] dark:border-app-border dark:bg-app-surface dark:text-app-text">
              <CalendarDays size={20} strokeWidth={1.6} />
              <span>Today</span>
            </div>
          </section>

          {!isLoadingSites && !siteError && !selectedSite && (
            <div className="rounded-lg border border-app-border bg-app-surface p-8 text-center text-sm text-app-text-muted">
              Select a site from the header to view its analytics.
            </div>
          )}

          {selectedSite && (
            <>
              {/* Occupancy heading and KPI groups */}
              <section className="flex flex-col gap-3">
                <div className="flex h-8 items-center pt-2">
                  <h2 className="text-[18px] font-medium leading-5 tracking-[0.02em] text-[#1D1D1B] dark:text-app-text">
                    Occupancy
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.905fr)_minmax(320px,1fr)]">
                  {/* First Figma card groups Live Occupancy and Footfall. */}
                  <div className="flex min-h-[136px] min-w-0 items-center rounded-lg border border-transparent bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.02)] dark:border-app-border dark:bg-app-surface">
                    <div className="grid w-full grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] sm:gap-6">
                      <MetricCard
                        title="Live Occupancy"
                        value={liveValue}
                        description={liveDescription}
                        icon={Activity}
                      />

                      <div className="h-px w-full bg-[#EBF2FF] sm:h-[104px] sm:w-px" aria-hidden="true" />

                      <MetricCard
                        title="Today's Footfall"
                        value={loading && !data.footfall ? "..." : footfallValue}
                        description={
                          errors.footfall
                            ? "Footfall data unavailable"
                            : formatComparison(footfallComparison)
                        }
                        trendDirection={footfallComparison?.direction}
                        icon={Users}
                      />
                    </div>
                  </div>

                  {/* Average dwell time is the separate Figma KPI card. */}
                  <div className="flex min-h-[136px] min-w-0 items-center rounded-lg border border-transparent bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.02)] dark:border-app-border dark:bg-app-surface">
                    <MetricCard
                      title="Avg Dwell Time"
                      value={loading && !data.dwell ? "..." : dwellValue}
                      description={
                        data.dwell
                          ? formatComparison(dwellComparison)
                          : errors.dwell
                            ? "Dwell data unavailable"
                            : "Average visitor dwell time"
                      }
                      trendDirection={dwellComparison?.direction}
                      icon={Clock3}
                    />
                  </div>
                </div>

                {/* Overall Occupancy chart: heading and native legend live inside ApexCharts. */}
                <div className="flex h-[327px] min-w-0 flex-col overflow-hidden rounded-lg border border-transparent bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.02)] dark:border-app-border dark:bg-app-surface">
                  {loading && !data.occupancy ? (
                    <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-app-text-muted">
                      Loading occupancy data...
                    </div>
                  ) : errors.occupancy ? (
                    <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-app-danger">
                      {errors.occupancy}
                    </div>
                  ) : data.occupancy ? (
                    <OccupancyChart data={data.occupancy.buckets} />
                  ) : (
                    <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-app-text-muted">
                      Select a site to view occupancy.
                    </div>
                  )}
                </div>
              </section>

              {/* Demographics: 328px donut card + flexible analysis card. */}
              <section className="flex flex-col gap-3">
                <h2 className="text-[18px] font-medium leading-5 tracking-[0.02em] text-[#1D1D1B] dark:text-app-text">
                  Demographics
                </h2>

                <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[328px_minmax(0,1fr)]">
                  <div className="flex h-[375px] min-w-0 flex-col rounded-lg border border-transparent bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.02)] dark:border-app-border dark:bg-app-surface">
                    <h3 className="h-5 shrink-0 text-[16px] font-medium leading-5 tracking-[0.02em] text-[#1D1D1B] dark:text-app-text">
                      Chart of Demographics
                    </h3>

                    <div className="min-h-0 flex-1 pt-2">
                      {loading && !data.demographics ? (
                        <div className="flex h-full items-center justify-center text-sm text-app-text-muted">
                          Loading demographics...
                        </div>
                      ) : errors.demographics ? (
                        <div className="flex h-full items-center justify-center text-sm text-app-danger">
                          {errors.demographics}
                        </div>
                      ) : data.demographics ? (
                        <DemographicsDonutChart data={data.demographics.buckets} />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-app-text-muted">
                          Select a site to view demographics.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex min-h-[423px] min-w-0 flex-col rounded-lg border border-transparent bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.02)] dark:border-app-border dark:bg-app-surface">
                    {loading && !data.demographics ? (
                      <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-app-text-muted">
                        Loading demographics...
                      </div>
                    ) : errors.demographics ? (
                      <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-app-danger">
                        {errors.demographics}
                      </div>
                    ) : data.demographics ? (
                      <DemographicsChart data={data.demographics.buckets} />
                    ) : (
                      <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-app-text-muted">
                        Select a site to view demographics.
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
