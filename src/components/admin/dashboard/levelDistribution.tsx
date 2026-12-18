import { DashboardStatistics } from "@/services/dashboardService";
import { Layers } from "lucide-react";
import VerticalBarChart from "./charts/verticalBarChart";

export default function LevelDistribution({
  records,
  totalUsers,
}: {
  records: DashboardStatistics["levelDistribution"];
  totalUsers: number;
}) {
  const progressedPlayers = records
    .filter(
      (item) =>
        item.level !== null &&
        item.level > 1
    )
    .reduce(
      (sum, item) => sum + item.count,
      0
    );

  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Player Level Distribution</h2>

          <p>
            Current progression of registered players.
          </p>
        </div>

        <Layers size={19} />
      </div>

      <div className="da-chart-summary">
        <div>
          <span>Total players</span>
          <strong>{totalUsers}</strong>
        </div>

        <div>
          <span>Players beyond Level 1</span>
          <strong>{progressedPlayers}</strong>
        </div>
      </div>

      <VerticalBarChart
        items={records.map((item) => ({
          label: item.name,
          value: item.count,
          color:
            item.id === "unknown"
              ? "#C5CCC2"
              : "#79A477",
        }))}
        unit="players"
      />

      <div className="da-chart-legend">
        <i />
        Number of players
      </div>
    </section>
  );
}