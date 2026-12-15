
import { useMemo } from "react";

import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

import { useTheme } from "../../../contexts/ThemeContext";

import type { DemographicsBucket } from "../types/analytics";

interface DemographicsDonutChartProps {
    data: DemographicsBucket[];
}

const MALE_COLOR = "#80AEAB";
const FEMALE_COLOR = "#B7DEDC";

// Human pictogram used by the native ApexCharts legend.
const MALE_ICON = `
  <svg xmlns="http://www.w3.org/2000/svg"
    width="18" height="34" viewBox="0 0 18 34"
    style="display:block;flex-shrink:0">
    <circle cx="9" cy="4.5" r="3.3" fill="${MALE_COLOR}"/>
    <path
      d="M5.9 9.1c-1.7 0-2.9 1.3-2.9 3v7.2
      c0 1.2 1.6 1.3 1.9.1l1-4.7v17.1
      c0 1.8 2.7 1.8 2.7 0v-10h.8v10
      c0 1.8 2.7 1.8 2.7 0V14.7l1 4.7
      c.3 1.2 1.9 1.1 1.9-.1v-7.2
      c0-1.7-1.2-3-2.9-3z"
      fill="${MALE_COLOR}"
    />
  </svg>
`;

const FEMALE_ICON = `
  <svg xmlns="http://www.w3.org/2000/svg"
    width="18" height="34" viewBox="0 0 18 34"
    style="display:block;flex-shrink:0">
    <circle cx="9" cy="4.5" r="3.3" fill="${FEMALE_COLOR}"/>
    <path
      d="M6.2 9.2c-1.3 0-2.3 1.1-2.3 2.5
      L2.7 25c-.1 1.1 1.4 1.4 1.8.3l1.8-6.1
      -.8 11.6c0 .7.5 1.2 1.1 1.2h4.8
      c.6 0 1.1-.5 1.1-1.2l-.8-11.6
      1.8 6.1c.4 1.1 1.9.8 1.8-.3l-1.2-13.3
      c0-1.4-1-2.5-2.3-2.5z"
      fill="${FEMALE_COLOR}"
    />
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
            text: isDarkMode ? "#A8B7CC" : "#667085",
            title: isDarkMode ? "#F1F5F9" : "#172033",
            surface: isDarkMode ? "#13243A" : "#FFFFFF",
        }),
        [isDarkMode],
    );

    // Select the latest hourly bucket containing demographic values.
    const latestBucket = useMemo(
        () =>
            [...data]
                .reverse()
                .find(
                    (bucket) =>
                        bucket.male + bucket.female > 0,
                ) ?? null,
        [data],
    );

    const maleValue = latestBucket?.male ?? 0;
    const femaleValue = latestBucket?.female ?? 0;

    const total = maleValue + femaleValue;

    const malePercentage =
        total > 0
            ? Math.round((maleValue / total) * 100)
            : 0;

    const femalePercentage = 100 - malePercentage;

    const series = useMemo(
        () => [maleValue, femaleValue],
        [maleValue, femaleValue],
    );

    const options = useMemo<ApexOptions>(
        () => ({
            chart: {
                id: "demographics-donut-chart",
                type: "donut",
                height: 360,

                background: "transparent",
                foreColor: palette.text,
                fontFamily: "Arial, Helvetica, sans-serif",
                toolbar: {
                    show: false,
                },
                animations: {
                    enabled: true,
                    speed: 500,
                },
                offsetY: 0,
            },

            labels: ["Males", "Females"],

            colors: [MALE_COLOR, FEMALE_COLOR],

            dataLabels: {
                enabled: false,
            },

            stroke: {
                show: true,
                width: 2,
                colors: [palette.surface],
            },

            plotOptions: {
                pie: {
                    startAngle: 55,
                    endAngle: 415,
                    customScale: 0.82,
                    offsetX: 0,
                    offsetY: -8,
                    expandOnClick: false,
                    borderRadius: 6,
                    spacing: 4,

                    donut: {
                        size: "69%",
                        background: "transparent",
                        labels: {
                            show: true,
                            total: {
                                show: true,
                                showAlways: true,
                                label: "Total Crowd",
                                formatter: () => "100%",
                            },
                        },
                    },
                },
            },

            // Native ApexCharts legend with custom human pictograms.


            legend: {
                show: true,
                position: "bottom",
                horizontalAlign: "left",
                floating: false,

                // Restrict width to make the two entries wrap vertically.
                width: 145,

                // Do not set a fixed height; prevents legend scrolling.
                offsetX: 0,
                offsetY: -2,

                fontSize: "14px",
                fontWeight: 400,

                labels: {
                    colors: palette.title,
                },

                markers: {
                    size: 0,
                    strokeWidth: 0,
                    fillColors: [MALE_COLOR, FEMALE_COLOR],
                },

                formatter: (seriesName, opts) => {
                    const isMale = opts.seriesIndex === 0;

                    const percentage = isMale
                        ? malePercentage
                        : femalePercentage;

                    const icon = isMale ? MALE_ICON : FEMALE_ICON;
                    const label = isMale ? "Males" : "Females";

                    return `
      <span style="
        display:inline-flex;
        align-items:center;
        gap:10px;
        min-height:34px;
        white-space:nowrap;
        color:${palette.title};
        font-family:Arial,Helvetica,sans-serif;
        font-size:14px;
        font-weight:400;
      ">
        ${icon}
        <span>${percentage}% ${label}</span>
      </span>
    `;
                },

                itemMargin: {
                    horizontal: 0,
                    vertical: 5,
                },

                onItemClick: {
                    toggleDataSeries: true,
                },

                onItemHover: {
                    highlightDataSeries: true,
                },
            },



            tooltip: {
                enabled: true,
                theme: isDarkMode ? "dark" : "light",

                y: {
                    formatter: (value) => formatNumber(value),
                    title: {
                        formatter: (seriesName) => `${seriesName}: `,
                    },
                },
            },

            states: {
                hover: {
                    filter: {
                        type: "lighten",
                        value: 0.04,
                    },
                },
                active: {
                    filter: {
                        type: "none",
                    },
                },
            },

            responsive: [
                {
                    breakpoint: 480,
                    options: {
                        chart: {
                            height: 330,
                        },
                        legend: {
                            width: 145,
                            horizontalAlign: "left",
                        },
                        plotOptions: {
                            pie: {
                                customScale: 0.82,
                            },
                        },
                    },
                },
            ],

            noData: {
                text: "No demographic distribution available.",
                align: "center",
                verticalAlign: "middle",
                style: {
                    color: palette.text,
                    fontSize: "13px",
                },
            },
        }),
        [
            palette,
            isDarkMode,
            malePercentage,
            femalePercentage,
        ],
    );

    if (!latestBucket || total <= 0) {
        return (
            <div className="flex min-h-[300px] items-center justify-center text-center text-sm text-app-text-muted">
                No demographic distribution is available.
            </div>
        );
    }


    return (
        <div className="flex w-full justify-center">
            <div className="mx-auto w-full max-w-[360px] min-w-0">
                <Chart
                    type="donut"
                    options={options}
                    series={series}
                    width="100%"
                    height={360}
                />
            </div>
        </div>
    );

}
