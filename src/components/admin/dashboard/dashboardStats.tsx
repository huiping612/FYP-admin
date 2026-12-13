import {
  Users,
  Gamepad2,
  ScanLine,
  Target,
  Clock3,
  Award,
} from "lucide-react";

import type {
  DashboardStatistics,
} from "@/services/dashboardService";

type Props = {
  overview: DashboardStatistics["overview"];
  periodLabel: string;
};

function formatNumber(value: number | null): string {
  return value === null
    ? "—"
    : value.toLocaleString("en-MY", {
        maximumFractionDigits: 1,
      });
}

function formatPercent(value: number | null): string {
  return value === null
    ? "—"
    : `${value.toFixed(1)}%`;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null) return "—";

  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const remaining = total % 60;

  return minutes > 0
    ? `${minutes}m ${remaining}s`
    : `${remaining}s`;
}

export default function DashboardStats({
  overview,
  periodLabel,
}: Props) {
  const cards = [
    {
      label: "Total Players",
      value: formatNumber(overview.totalUsers),
      note: "All registered players",
      icon: Users,
      tone: "green",
    },
    {
      label: "Game Sessions",
      value: formatNumber(overview.totalSessions),
      note: periodLabel,
      icon: Gamepad2,
      tone: "blue",
    },
    {
      label: "Waste Scans",
      value: formatNumber(overview.totalScans),
      note: periodLabel,
      icon: ScanLine,
      tone: "orange",
    },
    {
      label: "Overall Game Accuracy",
      value: formatPercent(overview.averageAccuracy),
      note: "Correct answers / valid attempts",
      icon: Target,
      tone: "green",
    },
    {
      label: "Average Play Time",
      value: formatDuration(overview.averageDuration),
      note: "Per timed session",
      icon: Clock3,
      tone: "blue",
    },
    {
      label: "Badges Earned",
      value: formatNumber(overview.totalBadges),
      note: periodLabel,
      icon: Award,
      tone: "orange",
    },
  ];

  return (
    <div className="da-stat-grid">
      {cards.map(
        ({ label, value, note, icon: Icon, tone }) => (
          <section
            className="da-card da-stat-card"
            key={label}
          >
            <div className="da-stat-header">
              <span>{label}</span>

              <div className={`da-icon ${tone}`}>
                <Icon size={19} />
              </div>
            </div>

            <strong className="da-stat-number">
              {value}
            </strong>

            <p>{note}</p>
          </section>
        )
      )}
    </div>
  );
}