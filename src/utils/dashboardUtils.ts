import type { DashboardPeriod } from "@/services/dashboardService";

export const CHART_COLORS = [
  "#79A477",
  "#D8AD78",
  "#8FAFC5",
  "#A89AC5",
  "#A8BA82",
  "#C6A58F",
];

export function formatNumber(value: number | null): string {
  return value === null
    ? "—"
    : value.toLocaleString("en-MY", {
        maximumFractionDigits: 1,
      });
}

export function formatPercent(value: number | null): string {
  return value === null
    ? "—"
    : `${value.toFixed(1)}%`;
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null) return "—";

  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const remaining = total % 60;

  return minutes > 0
    ? `${minutes}m ${remaining}s`
    : `${remaining}s`;
}

export function formatImprovement(value: number | null): string {
  if (value === null) return "—";

  const sign = value > 0 ? "+" : "";

  return `${sign}${value.toFixed(1)} pp`;
}

export function getPeriodLabel(period: DashboardPeriod): string {
  switch (period) {
    case "7":
      return "Last 7 days";

    case "30":
      return "Last 30 days";

    default:
      return "All time";
  }
}