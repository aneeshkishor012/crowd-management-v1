
import { useMemo } from "react";

import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

import { useTheme } from "../../../contexts/ThemeContext";

import type { DemographicsBucket } from "../types/analytics";

interface DemographicsChartProps {
  data: DemographicsBucket[];
}

function formatLocalTime(value: string): string {
  const match = value.match(/(\d{1,2}):(\d{2})(?::\d{2})?$/);

  if (!match) return value;

  return `${String(Number(match[1])).padStart(2, "0")}:${match[2]}`;
}

export default function DemographicsChart({
  data,
}: DemographicsChartProps) {
  const { theme } = useTheme();

  const isDarkMode = theme === "dark";

  const palette = useMemo(
    () => ({
      text: isDarkMode ? "#A8B7CC" : "#667085",
      title: isDarkMode ? "#F1F5F9" : "#172033",
      grid: isDarkMode ? "#304158" : "#E4E7EC",
      male: "#80AEAB",
      female: "#B7DEDC",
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
      {
        name: "Male",
        data: chartData.map((item) => item.male),
      },
      {
        name: "Female",
        data: chartData.map((item) => item.female),
      },
    ],
    [chartData],
  );

  const maxValue = Math.max(
    0,
    ...chartData.flatMap((item) => [item.male, item.female]),
  );

  const yAxisMax = Math.max(
    20,
    Math.ceil((maxValue + 10) / 20) * 20,
  );

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        id: "demographics-analysis-chart",
        type: "area",
        background: "transparent",
        foreColor: palette.text,
        fontFamily: "Arial, Helvetica, sans-serif",
        toolbar: {
          show: false,
        },
        zoom: {
          enabled: false,
        },
        animations: {
          enabled: true,
          speed: 500,
        },
        parentHeightOffset: 0,
      },

      // Chart heading aligned to the left.
      title: {
        text: "Demographics Analysis",
        align: "left",
        margin: 0,
        offsetX: 0,
        offsetY: 20,
        style: {
          fontSize: "14px",
          fontWeight: 600,
          color: palette.title,
        },
      },

      colors: [palette.male, palette.female],

      dataLabels: {
        enabled: false,
      },

      stroke: {
        curve: "smooth",
        width: 2.2,
        lineCap: "round",
      },

      fill: {
        type: "gradient",
        gradient: {
          shadeIntensity: 0.2,
          opacityFrom: 0.14,
          opacityTo: 0.025,
          stops: [0, 90, 100],
        },
      },

      markers: {
        size: 0,
        hover: {
          size: 5,
          sizeOffset: 2,
        },
      },

      grid: {
        show: true,
        borderColor: palette.grid,
        strokeDashArray: 3,
        position: "back",
        padding: {
          top: 4,
          right: 12,
          bottom: 0,
          left: 8,
        },
      },

      // Native interactive legend aligned to the right.
      legend: {
        show: true,
        showForSingleSeries: true,
        position: "top",
        horizontalAlign: "right",
        floating: false,
        offsetX: 0,
        offsetY: 2,
        fontSize: "12px",
        fontWeight: 400,
        inverseOrder: false,
        labels: {
          colors: palette.text,
        },
        markers: {
          width: 9,
          height: 9,
          radius: 12,
          fillColors: [palette.male, palette.female],
          strokeWidth: 0,
        },
        itemMargin: {
          horizontal: 8,
          vertical: 0,
        },
        onItemClick: {
          toggleDataSeries: true,
        },
        onItemHover: {
          highlightDataSeries: true,
        },
      },

      xaxis: {
        type: "category",
        categories: chartData.map((item) => item.time),
        tickAmount: Math.min(chartData.length, 10),
        tickPlacement: "on",
        axisBorder: {
          show: true,
          color: palette.grid,
        },
        axisTicks: {
          show: false,
        },
        labels: {
          show: true,
          rotate: 0,
          trim: false,
          hideOverlappingLabels: true,
          style: {
            colors: palette.text,
            fontSize: "11px",
          },
        },
        title: {
          text: "Time",
          style: {
            color: palette.title,
            fontSize: "13px",
            fontWeight: 400,
          },
        },
      },

      yaxis: {
        min: 0,
        max: yAxisMax,
        tickAmount: yAxisMax / 20,
        labels: {
          formatter: (value) => String(Math.round(value)),
          style: {
            colors: palette.text,
            fontSize: "11px",
          },
        },
        title: {
          text: "Count",
          style: {
            color: palette.title,
            fontSize: "13px",
            fontWeight: 400,
          },
        },
      },

      tooltip: {
        enabled: true,
        shared: true,
        intersect: false,
        theme: isDarkMode ? "dark" : "light",
        y: {
          formatter: (value) => `${value}`,
        },
      },

      noData: {
        text: "No demographics data available",
        align: "center",
        verticalAlign: "middle",
        style: {
          color: palette.text,
          fontSize: "13px",
        },
      },

      responsive: [
        {
          breakpoint: 640,
          options: {
            chart: {
              height: 280,
            },
            legend: {
              horizontalAlign: "right",
              fontSize: "11px",
              itemMargin: {
                horizontal: 4,
              },
            },
            grid: {
              padding: {
                left: 0,
                right: 4,
              },
            },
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
    <div className="w-full min-w-0">
      <Chart
        type="area"
        options={options}
        series={series}
        height={310}
        width="100%"
      />
    </div>
  );
}
