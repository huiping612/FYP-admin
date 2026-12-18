import Link from "next/link";
import { RefreshCw } from "lucide-react";

import type { DashboardPeriod } from "@/services/dashboardService";

type Props = {
  period: DashboardPeriod;
};

const PERIODS = [
  { value: "all", label: "All time" },
  { value: "30", label: "30 days" },
  { value: "7", label: "7 days" },
] as const;

export default function DashboardHeader({ period }: Props) {
  return (
    <header className="da-page-header">
      <div className="da-heading-text">
        <div className="th-kicker">
          YOUR COMMUNITY, WELL MANAGED
        </div>

        <h1 className="th-title">Dashboard.</h1>

        <p className="th-subtitle">
          Monitor player engagement, game performance
          and learning progress.
        </p>
      </div>

      <div className="da-header-actions">
        <div
          className="da-period-filter"
          aria-label="Statistics period"
        >
          {PERIODS.map(({ value, label }) => (
            <Link
              key={value}
              href={`/dashboard?period=${value}`}
              className={period === value ? "active" : ""}
              aria-current={
                period === value ? "page" : undefined
              }
            >
              {label}
            </Link>
          ))}
        </div>

        <a
          href={`/dashboard?period=${period}`}
          className="da-refresh"
        >
          <RefreshCw size={15} />
          Refresh
        </a>
      </div>
    </header>
  );
}