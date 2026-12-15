
import { TrendingDown, TrendingUp } from "lucide-react";

type TrendDirection = "up" | "down";

interface MetricCardProps {
  title: string;
  value: string;
  description: string;
  trendDirection?: TrendDirection;
}

export default function MetricCard({
  title,
  value,
  description,
  trendDirection,
}: MetricCardProps) {
  const TrendIcon =
    trendDirection === "down" ? TrendingDown : TrendingUp;

  return (
    <article className="flex min-h-[148px] min-w-0 flex-col justify-between bg-app-surface px-4 py-4 sm:px-5">

      <h3 className="text-[15px] font-medium text-app-text">
        {title}
      </h3>

      <p className="mt-3 text-[26px] font-semibold leading-tight tracking-tight text-app-text">
        {value}
      </p>

      {/* Figma-style trend icon and supporting text */}
      <div className="mt-4 flex min-h-5 items-center gap-2">
        {trendDirection && (
          <TrendIcon
            size={18}
            strokeWidth={1.6}
            aria-hidden="true"
            className={
              trendDirection === "up"
                ? "shrink-0 text-[#55BFA5]"
                : "shrink-0 text-[#B94B43]"
            }
          />
        )}

        <span className="text-[13px] text-app-text-muted">
          {description}
        </span>
      </div>
    </article>
  );
}
