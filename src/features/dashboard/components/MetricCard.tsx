import {
  Minus,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import type { TrendDirection } from "../utils/comparison";

interface MetricCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  trendDirection?: TrendDirection;
}

const TREND_ICONS = {
  up: TrendingUp,
  down: TrendingDown,
  flat: Minus,
} as const;

const TREND_COLORS = {
  up: "text-[#2DC487]",
  down: "text-[#B42018]",
  flat: "text-app-text-muted",
} as const;

/**
 * KPI content only. The surrounding card and KPI grouping are owned by
 * OverviewPage so the first two metrics can share one Figma-style card.
 */
export default function MetricCard({
  title,
  value,
  description,
  icon: MetricIcon,
  trendDirection,
}: MetricCardProps) {
  const TrendIcon = trendDirection
    ? TREND_ICONS[trendDirection]
    : null;

  return (
    <article className="flex h-full min-h-[104px] min-w-0 flex-col justify-between">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <h3 className="min-w-0 text-[16px] font-medium leading-5 text-[#030303] dark:text-app-text">
          {title}
        </h3>

        <span className="flex size-8 shrink-0 items-center justify-center rounded-[4px] bg-[rgba(187,187,187,0.12)] text-[#344054] dark:bg-white/10 dark:text-app-text-muted">
          <MetricIcon size={20} strokeWidth={1.65} aria-hidden="true" />
        </span>
      </div>

      <p className="mt-2 text-[24px] font-medium leading-7 tracking-[0.1px] text-[#030303] dark:text-app-text">
        {value}
      </p>

      <div className="mt-2 flex min-h-5 min-w-0 items-center gap-2">
        {TrendIcon && trendDirection && (
          <TrendIcon
            size={16}
            strokeWidth={1.7}
            aria-hidden="true"
            className={`shrink-0 ${TREND_COLORS[trendDirection]}`}
          />
        )}

        <span className="min-w-0 text-[14px] font-light leading-[18px] tracking-[0.1px] text-[rgba(13,13,13,0.63)] dark:text-app-text-muted">
          {description}
        </span>
      </div>
    </article>
  );
}
