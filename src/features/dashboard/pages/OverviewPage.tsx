
import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";

import { useAuth } from "../../../contexts/AuthContext";
import { useSites } from "../../sites/contexts/SitesContext";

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

import { getTodayUtcRange } from "../utils/dateRange";

import type {
  DemographicsResponse,
  DwellResponse,
  FootfallResponse,
  OccupancyResponse,
} from "../types/analytics";

// Dashboard API response state.
interface DashboardData {
  footfall: FootfallResponse | null;
  dwell: DwellResponse | null;
  occupancy: OccupancyResponse | null;
  demographics: DemographicsResponse | null;
}

// Individual API error state.
interface DashboardErrors {
  footfall: string | null;
  dwell: string | null;
  occupancy: string | null;
  demographics: string | null;
}

const EMPTY_DATA: DashboardData = {
  footfall: null,
  dwell: null,
  occupancy: null,
  demographics: null,
};

const EMPTY_ERRORS: DashboardErrors = {
  footfall: null,
  dwell: null,
  occupancy: null,
  demographics: null,
};

// Format numeric values.
function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

// Convert API dwell minutes into HHmin MMsec.
function formatDwellTime(minutesValue: number): string {
  const totalSeconds = Math.round(minutesValue * 60);

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}min ${String(
    seconds,
  ).padStart(2, "0")}sec`;
}

// Extract a useful error message.
function getErrorMessage(
  reason: unknown,
  fallback: string,
): string {
  return reason instanceof Error
    ? reason.message
    : fallback;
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

  const [data, setData] = useState<DashboardData>(
    EMPTY_DATA,
  );

  const [errors, setErrors] = useState<DashboardErrors>(
    EMPTY_ERRORS,
  );

  const [loading, setLoading] = useState(false);

  // Load analytics whenever the selected site changes.
  useEffect(() => {
    if (
      !isAuthenticated ||
      !token ||
      !selectedSiteId ||
      !selectedTimeZone
    ) {
      setData(EMPTY_DATA);
      setErrors(EMPTY_ERRORS);
      setLoading(false);

      return;
    }

    const controller = new AbortController();

    const loadAnalytics = async () => {
      setData(EMPTY_DATA);
      setErrors(EMPTY_ERRORS);
      setLoading(true);

      try {
        // Use the selected site's timezone for today's range.
        const { fromUtc, toUtc } = getTodayUtcRange(
          selectedTimeZone,
        );

        const request = {
          siteId: selectedSiteId,
          fromUtc,
          toUtc,
        };

        // Fetch all four analytics resources concurrently.
        // Each request is handled independently.
        const [
          footfallResult,
          dwellResult,
          occupancyResult,
          demographicsResult,
        ] = await Promise.allSettled([
          fetchFootfall(token, request, controller.signal),
          fetchDwell(token, request, controller.signal),
          fetchOccupancy(token, request, controller.signal),
          fetchDemographics(token, request, controller.signal),
        ] as const);

        if (controller.signal.aborted) return;

        // Store successful API responses independently.
        setData({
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
        });

        // Store individual API errors.
        setErrors({
          footfall:
            footfallResult.status === "rejected"
              ? getErrorMessage(
                  footfallResult.reason,
                  "Footfall request failed.",
                )
              : null,

          dwell:
            dwellResult.status === "rejected"
              ? getErrorMessage(
                  dwellResult.reason,
                  "Dwell request failed.",
                )
              : null,

          occupancy:
            occupancyResult.status === "rejected"
              ? getErrorMessage(
                  occupancyResult.reason,
                  "Occupancy request failed.",
                )
              : null,

          demographics:
            demographicsResult.status === "rejected"
              ? getErrorMessage(
                  demographicsResult.reason,
                  "Demographics request failed.",
                )
              : null,
        });
      } catch (requestError: unknown) {
        if (controller.signal.aborted) return;

        const message = getErrorMessage(
          requestError,
          "Unable to load dashboard data.",
        );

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

    // Cancel outdated requests when the selected site changes.
    return () => {
      controller.abort();
    };
  }, [
    token,
    isAuthenticated,
    selectedSiteId,
    selectedTimeZone,
  ]);

  // KPI values.
  const footfallValue = data.footfall
    ? formatNumber(data.footfall.footfall)
    : "—";

  const dwellValue = data.dwell
    ? formatDwellTime(data.dwell.avgDwellMinutes)
    : "—";

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">

      {/* =====================================================
          OVERVIEW SCROLL CONTAINER

          Header and sidebar remain fixed.
          Only this dashboard content area scrolls.
      ====================================================== */}

      <div
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain pr-1"
      >

        <div className="mx-auto w-full max-w-[1600px] space-y-6 pb-6">

          {/* =================================================
              PAGE HEADING AND DATE
          ================================================== */}

          <section className="flex flex-wrap items-center justify-between gap-4">

            <div>
              <h1 className="text-xl font-semibold text-app-text">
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

            {/* Today selector display */}
            <div className="flex h-[44px] w-[150px] shrink-0 items-center gap-3 rounded-md border border-app-border bg-app-surface px-4 text-sm text-app-text">

              <CalendarDays
                size={18}
                strokeWidth={1.6}
                className="text-app-text-muted"
              />

              <span>Today</span>

            </div>

          </section>

          {/* No selected site */}
          {!isLoadingSites && !siteError && !selectedSite && (
            <div className="rounded-lg border border-app-border bg-app-surface p-8 text-center text-sm text-app-text-muted">
              Select a site from the header to view its analytics.
            </div>
          )}

          {/* =================================================
              OCCUPANCY SECTION
          ================================================== */}

          {selectedSite && (
            <section className="space-y-3">

              <h2 className="text-base font-semibold text-app-text">
                Occupancy
              </h2>

              {/* KPI CARDS */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

                {/* Live Occupancy */}
                <MetricCard
                  title="Live Occupancy"
                  value="—"
                  description="Waiting for live occupancy event"
                  trendDirection="up"
                />

                {/* Today's Footfall */}
                <MetricCard
                  title="Today's Footfall"
                  value={
                    loading && !data.footfall
                      ? "..."
                      : footfallValue
                  }
                  description={
                    errors.footfall
                      ? "Footfall data unavailable"
                      : "Recorded footfall today"
                  }
                  trendDirection="down"
                />

                {/* Average Dwell Time */}
                <MetricCard
                  title="Avg Dwell Time"
                  value={
                    loading && !data.dwell
                      ? "..."
                      : dwellValue
                  }
                  description={
                    data.dwell
                      ? `Based on ${formatNumber(
                          data.dwell.dwellRecords,
                        )} dwell records`
                      : errors.dwell
                        ? "Dwell data unavailable"
                        : "Average visitor dwell time"
                  }
                  trendDirection="up"
                />

              </div>

              {/* =================================================
                  OVERALL OCCUPANCY CHART
              ================================================== */}

              <div className="rounded-lg border border-app-border bg-app-surface p-4">

                {loading && !data.occupancy ? (
                  <div className="flex min-h-[310px] items-center justify-center text-sm text-app-text-muted">
                    Loading occupancy data...
                  </div>
                ) : errors.occupancy ? (
                  <div className="flex min-h-[310px] items-center justify-center text-sm text-app-danger">
                    {errors.occupancy}
                  </div>
                ) : data.occupancy ? (
                  <OccupancyChart
                    data={data.occupancy.buckets}
                  />
                ) : (
                  <div className="flex min-h-[310px] items-center justify-center text-sm text-app-text-muted">
                    Select a site to view occupancy.
                  </div>
                )}

              </div>

            </section>
          )}

          {/* =================================================
              DEMOGRAPHICS SECTION
          ================================================== */}

          {selectedSite && (
            <section className="space-y-3">

              <h2 className="text-base font-semibold text-app-text">
                Demographics
              </h2>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,2.15fr)]">

                {/* DEMOGRAPHICS DONUT */}
                <div className="min-w-0 rounded-lg border border-app-border bg-app-surface p-4">

                  <h3 className="mb-2 text-sm font-semibold text-app-text">
                    Chart of Demographics
                  </h3>

                  {loading && !data.demographics ? (
                    <div className="flex min-h-[340px] items-center justify-center text-sm text-app-text-muted">
                      Loading demographics...
                    </div>
                  ) : errors.demographics ? (
                    <div className="flex min-h-[340px] items-center justify-center text-sm text-app-danger">
                      {errors.demographics}
                    </div>
                  ) : data.demographics ? (
                    <DemographicsDonutChart
                      data={data.demographics.buckets}
                    />
                  ) : (
                    <div className="flex min-h-[340px] items-center justify-center text-sm text-app-text-muted">
                      Select a site to view demographics.
                    </div>
                  )}

                </div>

                {/* DEMOGRAPHICS ANALYSIS */}
                <div className="min-w-0 rounded-lg border border-app-border bg-app-surface p-4">

                  {loading && !data.demographics ? (
                    <div className="flex min-h-[340px] items-center justify-center text-sm text-app-text-muted">
                      Loading demographics...
                    </div>
                  ) : errors.demographics ? (
                    <div className="flex min-h-[340px] items-center justify-center text-sm text-app-danger">
                      {errors.demographics}
                    </div>
                  ) : data.demographics ? (
                    <DemographicsChart
                      data={data.demographics.buckets}
                    />
                  ) : (
                    <div className="flex min-h-[340px] items-center justify-center text-sm text-app-text-muted">
                      Select a site to view demographics.
                    </div>
                  )}

                </div>

              </div>

            </section>
          )}

        </div>
      </div>
    </div>
  );
}
