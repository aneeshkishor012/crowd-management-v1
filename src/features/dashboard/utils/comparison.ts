export type TrendDirection = "up" | "down" | "flat";

export interface Comparison {
  direction: TrendDirection;
  /* Signed percentage change versus the reference value. */
  percent: number;
}

/*
 * Compare today with yesterday. Returns null when no meaningful
 * percentage exists, so the UI never shows Infinity% or NaN%.
 */
export function compareValues(
  today: number | null | undefined,
  yesterday: number | null | undefined,
): Comparison | null {
  if (
    today === null ||
    today === undefined ||
    yesterday === null ||
    yesterday === undefined ||
    !Number.isFinite(today) ||
    !Number.isFinite(yesterday)
  ) {
    return null;
  }

  if (yesterday === 0) {
    return today === 0
      ? { direction: "flat", percent: 0 }
      : null;
  }

  const percent = ((today - yesterday) / yesterday) * 100;

  // Treat changes under 0.05% as flat after rounding to one decimal.
  if (Math.abs(percent) < 0.05) {
    return { direction: "flat", percent: 0 };
  }

  return {
    direction: percent > 0 ? "up" : "down",
    percent,
  };
}

export function formatComparison(
  comparison: Comparison | null,
): string {
  if (!comparison) return "No data for yesterday to compare";

  if (comparison.direction === "flat") {
    return "No change vs yesterday";
  }

  const sign = comparison.direction === "up" ? "+" : "−";

  return `${sign}${Math.abs(comparison.percent).toFixed(1)}% vs yesterday`;
}
