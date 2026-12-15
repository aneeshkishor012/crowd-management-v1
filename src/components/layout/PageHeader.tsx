
import { CalendarDays } from "lucide-react";

interface PageHeaderProps {
  title: string;
}

export default function PageHeader({
  title,
}: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">

      <h1 className="text-xl font-semibold text-app-text">
        {title}
      </h1>

      {/* Date display from the supplied Figma reference.
          Date filtering will be implemented separately. */}
      <div className="flex items-center gap-3 rounded-md
        border border-app-border bg-app-surface px-4 py-2.5
        text-sm text-app-text">
        <CalendarDays size={19} />

        <span>Today</span>
      </div>

    </div>
  );
}
