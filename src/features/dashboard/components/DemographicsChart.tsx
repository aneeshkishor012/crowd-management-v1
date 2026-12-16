import { useMemo } from "react";

import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

import { useTheme } from "../../../contexts/useTheme";
import type { DemographicsBucket } from "../types/analytics";

interface DemographicsChartProps {
  data: DemographicsBucket[];
}

function formatLocalTime(value: string): string {
  const match = value.match(/(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return value;

  return `${String(Number(match[1])).padStart(2, "0")}:${match[2]}`;
}

export default function DemographicsChart({ data }: DemographicsChartProps) {
  const { theme } = useTheme();
  const isDarkMode = theme === "dark";

  const palette = useMemo(
    () => ({
      text: isDarkMode ? "#A8B7CC" : "rgba(13,13,13,0.63)",
      title: isDarkMode ? "#F1F5F9" : "#1D1D1B",
      grid: isDarkMode ? "#304158" : "rgba(13,13,13,0.10)",
      male: "rgba(42,127,125,0.6)",
      female: "rgba(71,178,176,0.4)",
    }),
    [isDarkMode],
  );

  const chartData = useMemo(
    () =>
      data.map((bucket) => ({
        time: formatLocalTime(bucket.local),
        male: bucket.male,
        female: bucket.female,
      })),
    [data],
  );

  const series = useMemo(
    () => [
      { name: "Male", data: chartData.map((item) => item.male) },
      { name: "Female", data: chartData.map((item) => item.female) },
    ],
    [chartData],
  );

  const maxValue = Math.max(
    0,
    ...chartData.flatMap((item) => [item.male, item.female]),
  );
  const yAxisMax = Math.max(10, Math.ceil(maxValue / 10) * 10);

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        id: "demographics-analysis-chart",
        type: "area",
        height: 390,
        background: "transparent",
        foreColor: palette.text,
        fontFamily: "'IBM Plex Sans', Arial, sans-serif",
        toolbar: { show: false },
        zoom: { enabled: false },
        animations: { enabled: true, speed: 500 },
        parentHeightOffset: 0,
      },

      title: {
        text: "Demographics Analysis",
        align: "left",
        margin: 0,
        offsetX: 0,
        offsetY: 10,
        style: {
          fontSize: "16px",
          fontWeight: 500,
          color: palette.title,
          fontFamily: "'IBM Plex Sans', Arial, sans-serif",
        },
      },

      colors: [palette.male, palette.female],
      dataLabels: { enabled: false },

      stroke: {
        curve: "smooth",
        width: 2,
        lineCap: "round",
      },

      fill: {
        type: "gradient",
        gradient: {
          shadeIntensity: 0.12,
          opacityFrom: 0.12,
          opacityTo: 0.01,
          stops: [0, 90, 100],
        },
      },

      markers: {
        size: 0,
        hover: { size: 5, sizeOffset: 2 },
      },

      grid: {
        show: true,
        borderColor: palette.grid,
        strokeDashArray: 3,
        position: "back",
        padding: { top: 6, right: 12, bottom: 2, left: 8 },
      },

      // Native interactive legend is kept in the same row as the title.
      legend: {
        show: true,
        showForSingleSeries: true,
        position: "top",
        horizontalAlign: "right",
        floating: false,
        offsetX: 0,
        offsetY: 0,
        fontSize: "14px",
        fontWeight: 300,
        inverseOrder: false,
        labels: { colors: palette.text },
        markers: {
          width: 8,
          height: 8,
          radius: 12,
          fillColors: [palette.male, palette.female],
          strokeWidth: 0,
        },
        itemMargin: { horizontal: 6, vertical: 0 },
        onItemClick: { toggleDataSeries: true },
        onItemHover: { highlightDataSeries: true },
      },

      xaxis: {
        type: "category",
        categories: chartData.map((item) => item.time),
        tickAmount: Math.min(chartData.length, 10),
        tickPlacement: "on",
        axisBorder: { show: true, color: palette.grid },
        axisTicks: { show: false },
        labels: {
          show: true,
          rotate: 0,
          trim: false,
          hideOverlappingLabels: true,
          style: {
            colors: palette.text,
            fontSize: "12px",
            fontFamily: "'IBM Plex Sans', Arial, sans-serif",
          },
        },
        title: {
          text: "Time",
          style: {
            color: palette.text,
            fontSize: "14px",
            fontWeight: 400,
            fontFamily: "'IBM Plex Sans', Arial, sans-serif",
          },
        },
      },

      yaxis: {
        min: 0,
        max: yAxisMax,
        tickAmount: 6,
        forceNiceScale: false,
        labels: {
          formatter: (value) => String(Math.round(value)),
          style: {
            colors: palette.text,
            fontSize: "12px",
            fontFamily: "'IBM Plex Sans', Arial, sans-serif",
          },
        },
        title: {
          text: "Count",
          style: {
            color: palette.text,
            fontSize: "14px",
            fontWeight: 400,
            fontFamily: "'IBM Plex Sans', Arial, sans-serif",
          },
        },
      },

      tooltip: {
        enabled: true,
        shared: true,
        intersect: false,
        theme: isDarkMode ? "dark" : "light",
        y: { formatter: (value) => `${value}` },
      },

      noData: {
        text: "No demographics data available",
        align: "center",
        verticalAlign: "middle",
        style: { color: palette.text, fontSize: "13px" },
      },

      responsive: [
        {
          breakpoint: 640,
          options: {
            chart: { height: 330 },
            legend: {
              horizontalAlign: "right",
              fontSize: "11px",
              itemMargin: { horizontal: 3 },
            },
            grid: { padding: { left: 0, right: 4 } },
          },
        },
      ],
    }),
    [chartData, yAxisMax, palette, isDarkMode],
  );

  if (chartData.length === 0) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-sm text-app-text-muted">
        No demographics data available.
      </div>
    );
  }

  return (
    <div className="h-full min-h-[355px] w-full min-w-0">
      <Chart
        type="area"
        options={options}
        series={series}
        height="100%"
        width="100%"
      />
    </div>
  );
}
