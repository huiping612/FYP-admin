import { DashboardStatistics } from "@/services/dashboardService";
import { Gamepad2 } from "lucide-react";

const COLORS = [
  "#79A477",
  "#D8AD78",
  "#8FAFC5",
  "#A89AC5",
  "#A8BA82",
  "#C6A58F",
];

export default function GamePopularity({
  records,
}: {
  records: DashboardStatistics["gamePopularity"];
}) {
  const total = records.reduce(
    (sum, game) => sum + game.count,
    0
  );

  let accumulated = 0;

  const segments = records.map((game, index) => {
    const color = COLORS[index % COLORS.length];

    const start = accumulated;

    const share =
      total > 0
        ? (game.count / total) * 100
        : 0;

    accumulated += share;

    return {
      ...game,
      color,
      share,
      gradient:
        `${color} ${start}% ${accumulated}%`,
    };
  });

  const gradient =
    total > 0
      ? `conic-gradient(${segments
          .map((segment) => segment.gradient)
          .join(", ")})`
      : "#E9EEE6";

  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Game Popularity</h2>
          <p>Distribution of gameplay sessions.</p>
        </div>

        <Gamepad2 size={19} />
      </div>

      <div className="da-donut-wrapper">
        <div
          className="da-donut-chart"
          style={{ background: gradient }}
        >
          <div className="da-donut-center">
            <strong>{total}</strong>
            <span>Game sessions</span>
          </div>
        </div>
      </div>

      <div className="da-donut-legend">
        {segments.map((game, index) => (
          <div
            className="da-donut-legend-row"
            key={`${game.name}-${index}`}
          >
            <div>
              <i
                style={{
                  backgroundColor: game.color,
                }}
              />
              <span>{game.name}</span>
            </div>

            <div className="da-donut-legend-value">
              <strong>
                {game.share.toFixed(1)}%
              </strong>

              <small>
                {game.count} sessions
              </small>
            </div>
          </div>
        ))}
      </div>

      {!total && (
        <p className="da-empty">
          No game sessions recorded.
        </p>
      )}
    </section>
  );
}