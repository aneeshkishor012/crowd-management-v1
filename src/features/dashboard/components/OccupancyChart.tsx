import { useMemo } from "react";

import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

import { useTheme } from "../../../contexts/useTheme";
import type { OccupancyBucket } from "../types/analytics";

interface OccupancyChartProps {
  data: OccupancyBucket[];
}

function formatLocalTime(value: string): string {
  const match = value.match(/(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return value;

  return `${String(Number(match[1])).padStart(2, "0")}:${match[2]}`;
}

export default function OccupancyChart({ data }: OccupancyChartProps) {
  const { theme } = useTheme();
  const isDarkMode = theme === "dark";

  const palette = useMemo(
    () => ({
      text: isDarkMode ? "#A8B7CC" : "rgba(13,13,13,0.63)",
      title: isDarkMode ? "#F1F5F9" : "#1D1D1B",
      grid: isDarkMode ? "#304158" : "rgba(13,13,13,0.10)",
      line: "#009490",
      annotation: "#B42018",
    }),
    [isDarkMode],
  );

  const chartData = useMemo(
    () =>
      data.map((bucket) => ({
        time: formatLocalTime(bucket.local),
        value: bucket.avg,
      })),
    [data],
  );

  const categories = chartData.map((item) => item.time);
  const latestTime = categories.at(-1);

  const series = useMemo(
    () => [
      {
        name: "Occupancy",
        data: chartData.map((item) => item.value),
      },
    ],
    [chartData],
  );

  const maxValue = Math.max(0, ...chartData.map((item) => item.value));
  const yAxisMax = Math.max(50, Math.ceil((maxValue + 10) / 50) * 50);

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        id: "overall-occupancy-chart",
        type: "area",
        height: 295,
        background: "transparent",
        foreColor: palette.text,
        fontFamily: "'IBM Plex Sans', Arial, sans-serif",
        toolbar: { show: false },
        zoom: { enabled: false },
        animations: { enabled: true, speed: 500 },
        parentHeightOffset: 0,
      },

      title: {
        text: "Overall Occupancy",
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

      colors: [palette.line],
      dataLabels: { enabled: false },

      stroke: {
        curve: "smooth",
        width: 2,
        lineCap: "round",
      },

      fill: {
        type: "gradient",
        gradient: {
          shadeIntensity: 0.15,
          opacityFrom: 0.18,
          opacityTo: 0.015,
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
        padding: { top: 6, right: 12, bottom: 0, left: 8 },
        xaxis: { lines: { show: true } },
        yaxis: { lines: { show: true } },
      },

      // Keep ApexCharts' native, clickable legend beside the chart title.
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
        labels: { colors: palette.text },
        markers: {
          width: 8,
          height: 8,
          radius: 12,
          fillColors: [palette.line],
          strokeWidth: 0,
        },
        itemMargin: { horizontal: 4, vertical: 0 },
        onItemClick: { toggleDataSeries: true },
        onItemHover: { highlightDataSeries: true },
      },

      xaxis: {
        type: "category",
        categories,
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
            fontSize: "11px",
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
        tickAmount: yAxisMax / 50,
        forceNiceScale: false,
        labels: {
          formatter: (value) => String(Math.round(value)),
          style: {
            colors: palette.text,
            fontSize: "11px",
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
        theme: isDarkMode ? "dark" : "light",
        x: { show: true },
        y: {
          formatter: (value) => `${value}`,
          title: { formatter: () => "Occupancy: " },
        },
        marker: { show: true },
      },

      // The marker represents the latest REST bucket, not a socket event.
      annotations: {
        xaxis: latestTime
          ? [
              {
                x: latestTime,
                borderColor: palette.annotation,
                strokeDashArray: 4,
                borderWidth: 1.5,
                label: {
                  text: "LIVE",
                  orientation: "vertical",
                  position: "top",
                  borderColor: palette.annotation,
                  offsetY: -2,
                  style: {
                    background: palette.annotation,
                    color: "#FFFFFF",
                    fontSize: "10px",
                    fontWeight: 700,
                    fontFamily: "'IBM Plex Sans', Arial, sans-serif",
                  },
                },
              },
            ]
          : [],
      },

      noData: {
        text: "No occupancy data available",
        align: "center",
        verticalAlign: "middle",
        style: { color: palette.text, fontSize: "13px" },
      },

      responsive: [
        {
          breakpoint: 640,
          options: {
            chart: { height: 280 },
            legend: {
              horizontalAlign: "right",
              fontSize: "11px",
              itemMargin: { horizontal: 2 },
            },
            grid: { padding: { left: 0, right: 4 } },
          },
        },
      ],
    }),
    [categories, yAxisMax, latestTime, palette, isDarkMode],
  );

  if (chartData.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-app-text-muted">
        No occupancy data available.
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 w-full min-w-0">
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
