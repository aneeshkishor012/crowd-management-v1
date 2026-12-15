
import { useMemo } from "react";

import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

import { useTheme } from "../../../contexts/ThemeContext";

import type { OccupancyBucket } from "../types/analytics";

interface OccupancyChartProps {
    data: OccupancyBucket[];
}

function formatLocalTime(value: string): string {
    const match = value.match(/(\d{1,2}):(\d{2})(?::\d{2})?$/);

    if (!match) return value;

    return `${String(Number(match[1])).padStart(2, "0")}:${match[2]}`;
}

export default function OccupancyChart({
    data,
}: OccupancyChartProps) {
    const { theme } = useTheme();

    const isDarkMode = theme === "dark";

    // Theme colors are kept consistent with the application palette.
    const palette = useMemo(
        () => ({
            text: isDarkMode ? "#A8B7CC" : "#667085",
            title: isDarkMode ? "#F1F5F9" : "#172033",
            grid: isDarkMode ? "#304158" : "#E4E7EC",
            surface: isDarkMode ? "#13243A" : "#FFFFFF",
            line: "#80AEAB",
            annotation: "#B42318",
        }),
        [isDarkMode],
    );

    // Convert the confirmed API fields into ApexCharts categories and series.
    const chartData = useMemo(
        () =>
            data.map((bucket) => ({
                time: formatLocalTime(bucket.local),
                value: bucket.avg,
            })),
        [data],
    );

    const categories = chartData.map((item) => item.time);

    const series = useMemo(
        () => [
            {
                name: "Occupancy",
                data: chartData.map((item) => item.value),
            },
        ],
        [chartData],
    );

    const latestTime = categories.at(-1);

    // Keep the axis range appropriate for the actual returned values.
    const maxValue = Math.max(
        0,
        ...chartData.map((item) => item.value),
    );

    const yAxisMax = Math.max(
        50,
        Math.ceil((maxValue + 10) / 50) * 50,
    );

    const options = useMemo<ApexOptions>(
        () => ({
            title: {
                text: "Overall Occupancy",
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
            chart: {
                id: "overall-occupancy-chart",
                type: "area",
                height: 310,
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

            colors: [palette.line],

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
                    opacityFrom: 0.23,
                    opacityTo: 0.035,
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
                xaxis: {
                    lines: {
                        show: true,
                    },
                },
                yaxis: {
                    lines: {
                        show: true,
                    },
                },
            },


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
                labels: {
                    colors: palette.text,
                },
                markers: {
                    width: 9,
                    height: 9,
                    radius: 12,
                    fillColors: [palette.line],
                    strokeWidth: 0,
                },
                itemMargin: {
                    horizontal: 6,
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
                categories,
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
                tickAmount: yAxisMax / 50,
                forceNiceScale: false,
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
                theme: isDarkMode ? "dark" : "light",
                x: {
                    show: true,
                },
                y: {
                    formatter: (value) => `${value}`,
                    title: {
                        formatter: () => "Occupancy: ",
                    },
                },
                marker: {
                    show: true,
                },
            },

            // This is the latest REST data point, not a live event.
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
                                    fontWeight: 600,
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
                            horizontalAlign: "left",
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
        [
            categories,
            yAxisMax,
            latestTime,
            palette,
            isDarkMode,
        ],
    );

    if (chartData.length === 0) {
        return (
            <div className="flex min-h-[300px] items-center justify-center text-sm text-app-text-muted">
                No occupancy data available.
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
