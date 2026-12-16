import { useMemo } from "react";

import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

import { useTheme } from "../../../contexts/useTheme";
import type { DemographicsBucket } from "../types/analytics";

interface DemographicsDonutChartProps {
  data: DemographicsBucket[];
}

const MALE_COLOR = "rgba(42,127,125,0.6)";
const FEMALE_COLOR = "rgba(71,178,176,0.4)";

// The Figma design uses small male/female human pictograms in the legend.
const MALE_ICON = `
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="31" viewBox="0 0 12 31" style="display:block;flex-shrink:0">
    <circle cx="6" cy="3.8" r="2.35" fill="${MALE_COLOR}" />
    <path d="M4.1 7.1c-1 0-1.7.8-1.7 1.8v6.6c0 .8 1 .9 1.2.1l.6-3.1v17.1c0 1.4 2.1 1.4 2.1 0v-8h.6v8c0 1.4 2.1 1.4 2.1 0V12.5l.6 3.1c.2.8 1.2.7 1.2-.1V8.9c0-1-.7-1.8-1.7-1.8z" fill="${MALE_COLOR}" />
  </svg>
`;

const FEMALE_ICON = `
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="31" viewBox="0 0 12 31" style="display:block;flex-shrink:0">
    <circle cx="6" cy="3.8" r="2.35" fill="${FEMALE_COLOR}" />
    <path d="M4 7.1c-.9 0-1.6.8-1.6 1.8L1.7 20c-.1.8 1 .9 1.2.2l1.1-4.5-.5 14c0 .8.4 1.2 1 1.2h3c.6 0 1-.4 1-1.2L8 15.7l1.1 4.5c.2.7 1.3.6 1.2-.2l-.7-11.1c0-1-.7-1.8-1.6-1.8z" fill="${FEMALE_COLOR}" />
  </svg>
`;

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(value);
}

export default function DemographicsDonutChart({
  data,
}: DemographicsDonutChartProps) {
  const { theme } = useTheme();
  const isDarkMode = theme === "dark";

  const palette = useMemo(
    () => ({
      text: isDarkMode ? "#A8B7CC" : "rgba(13,13,13,0.63)",
      title: isDarkMode ? "#F1F5F9" : "#030303",
      surface: isDarkMode ? "#13243A" : "#FFFFFF",
    }),
    [isDarkMode],
  );

  // Use the latest non-zero hourly bucket returned by the demographics API.
  const latestBucket = useMemo(
    () =>
      [...data]
        .reverse()
        .find((bucket) => bucket.male + bucket.female > 0) ?? null,
    [data],
  );

  const maleValue = latestBucket?.male ?? 0;
  const femaleValue = latestBucket?.female ?? 0;
  const total = maleValue + femaleValue;

  const malePercentage =
    total > 0 ? Math.round((maleValue / total) * 100) : 0;
  const femalePercentage = total > 0 ? 100 - malePercentage : 0;

  const series = useMemo(
    () => [maleValue, femaleValue],
    [maleValue, femaleValue],
  );

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        id: "demographics-donut-chart",
        type: "donut",
        height: 307,
        background: "transparent",
        foreColor: palette.text,
        fontFamily: "'IBM Plex Sans', Arial, sans-serif",
        toolbar: { show: false },
        animations: { enabled: true, speed: 500 },
        offsetY: 0,
      },

      labels: ["Males", "Females"],
      colors: [MALE_COLOR, FEMALE_COLOR],
      dataLabels: { enabled: false },

      stroke: {
        show: true,
        width: 2,
        colors: [palette.surface],
      },

      plotOptions: {
        pie: {
          startAngle: 55,
          endAngle: 415,
          customScale: 0.78,
          offsetX: 0,
          offsetY: -5,
          expandOnClick: false,
          borderRadius: 6,
          spacing: 4,
          donut: {
            size: "69%",
            background: "transparent",
            labels: {
              show: true,
              name: {
                show: true,
                fontSize: "12px",
                fontWeight: 300,
                color: palette.text,
                offsetY: -2,
              },
              value: {
                show: true,
                fontSize: "18px",
                fontWeight: 500,
                color: palette.title,
                offsetY: 4,
                formatter: () => "100%",
              },
              total: {
                show: true,
                showAlways: true,
                label: "Total Crowd",
                fontSize: "12px",
                fontWeight: 300,
                color: palette.text,
                formatter: () => "100%",
              },
            },
          },
        },
      },

      // Native ApexCharts legend keeps click-to-toggle behaviour.
      // Its narrow width stacks Male and Female on separate rows.
      legend: {
        show: true,
        position: "bottom",
        horizontalAlign: "left",
        floating: false,
        width: 145,
        offsetX: 4,
        offsetY: -1,
        fontSize: "14px",
        fontWeight: 500,
        labels: { colors: palette.title },
        markers: {
          size: 0,
          strokeWidth: 0,
          fillColors: [MALE_COLOR, FEMALE_COLOR],
        },
        formatter: (_seriesName, opts) => {
          const isMale = (opts?.seriesIndex ?? 0) === 0;
          const percentage = isMale ? malePercentage : femalePercentage;
          const icon = isMale ? MALE_ICON : FEMALE_ICON;
          const label = isMale ? "Males" : "Females";

          return `
            <span style="display:inline-flex;align-items:center;gap:12px;min-height:31px;white-space:nowrap;color:${palette.title};font-family:'IBM Plex Sans',Arial,sans-serif;font-size:14px;font-weight:500;">
              ${icon}
              <span>${percentage}% ${label}</span>
            </span>
          `;
        },
        itemMargin: { horizontal: 0, vertical: 2 },
        onItemClick: { toggleDataSeries: true },
        onItemHover: { highlightDataSeries: true },
      },

      tooltip: {
        enabled: true,
        theme: isDarkMode ? "dark" : "light",
        y: {
          formatter: (value) => formatNumber(value ?? 0),
          title: {
            formatter: (seriesName) => `${seriesName}: `,
          },
        },
      },

      states: {
        hover: { filter: { type: "lighten", value: 0.04 } },
        active: { filter: { type: "none" } },
      },

      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: { height: 307 },
            legend: {
              width: 145,
              horizontalAlign: "left",
            },
            plotOptions: {
              pie: { customScale: 0.74 },
            },
          },
        },
      ],

      noData: {
        text: "No demographic distribution available.",
        align: "center",
        verticalAlign: "middle",
        style: { color: palette.text, fontSize: "13px" },
      },
    }),
    [palette, isDarkMode, malePercentage, femalePercentage],
  );

  if (!latestBucket || total <= 0) {
    return (
      <div className="flex h-full min-h-[240px] items-center justify-center text-center text-sm text-app-text-muted">
        No demographic distribution is available.
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full justify-center">
      <div className="h-full min-h-0 w-full max-w-[296px] min-w-0">
        <Chart
          type="donut"
          options={options}
          series={series}
          width="100%"
          height="100%"
        />
      </div>
    </div>
  );
}
