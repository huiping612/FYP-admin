import { DashboardStatistics } from "@/services/dashboardService";
import { formatPercent, formatNumber, formatDuration } from "@/utils/dashboardUtils";
import { Target, Gamepad2 } from "lucide-react";

export default function GamePerformance({
  records,
}: {
  records: DashboardStatistics["gamePerformance"];
}) {
  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Game Performance</h2>

          <p>
            Compare recorded player performance
            across game types.
          </p>
        </div>

        <Target size={19} />
      </div>

      <div className="da-table-scroll">
        <table className="da-table">
          <thead>
            <tr>
              <th>Game</th>
              <th>Sessions</th>
              <th>Players</th>
              <th>Accuracy</th>
              <th>Avg. Score</th>
              <th>Avg. XP</th>
              <th>Avg. Duration</th>
            </tr>
          </thead>

          <tbody>
            {records.map((record) => (
              <tr key={record.id}>
                <td>
                  <div className="da-game-name">
                    <div className="da-icon green">
                      <Gamepad2 size={17} />
                    </div>

                    <strong>{record.name}</strong>
                  </div>
                </td>

                <td>{record.sessions}</td>
                <td>{record.players}</td>

                <td>
                  <span className="da-accuracy">
                    {formatPercent(record.accuracy)}
                  </span>
                </td>

                <td>
                  {formatNumber(record.averageScore)}
                </td>

                <td>
                  {formatNumber(record.averageXp)}
                </td>

                <td>
                  {formatDuration(
                    record.averageDuration
                  )}
                </td>
              </tr>
            ))}

            {!records.length && (
              <tr>
                <td colSpan={7} className="da-empty">
                  No game performance records.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
