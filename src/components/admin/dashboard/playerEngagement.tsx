import { DashboardStatistics } from "@/services/dashboardService";
import { formatNumber, formatPercent } from "@/utils/dashboardUtils";

export default function PlayerEngagement({
  overview,
  periodLabel,
}: {
  overview: DashboardStatistics["overview"];
  periodLabel: string;
}) {
  const participation =
    overview.totalUsers > 0
      ? (
          overview.activePlayers /
          overview.totalUsers
        ) * 100
      : null;

  return (
    <section className="da-engagement-summary">
      <div className="da-engagement-heading">
        <h2>Player Engagement</h2>
        <p>{periodLabel}</p>
      </div>

      <div className="da-summary-metric">
        <span>Participating Players</span>

        <strong>
          {overview.activePlayers}
          <small> / {overview.totalUsers}</small>
        </strong>
      </div>

      <div className="da-summary-metric">
        <span>Sessions per Participating Player</span>

        <strong>
          {formatNumber(overview.averageSessions)}
        </strong>
      </div>

      <div className="da-summary-metric">
        <span>Player Participation</span>

        <strong>
          {formatPercent(participation)}
        </strong>
      </div>
    </section>
  );
}