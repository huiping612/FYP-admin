import { Layers } from "lucide-react";

import type {
  DashboardStatistics,
} from "@/services/dashboardService";

type Props = {
  records: DashboardStatistics["difficultyPerformance"];
};

function getAccuracyTone(
  accuracy: number | null
): string {
  if (accuracy === null) return "empty";
  if (accuracy >= 80) return "high";
  if (accuracy >= 60) return "medium";

  return "low";
}

function getDifficultyOrder(name: string): number {
  const normalized = name.toLowerCase();

  if (
    normalized.includes("beginner") ||
    normalized.includes("easy")
  ) {
    return 1;
  }

  if (
    normalized.includes("intermediate") ||
    normalized.includes("medium")
  ) {
    return 2;
  }

  if (
    normalized.includes("advanced") ||
    normalized.includes("hard")
  ) {
    return 3;
  }

  return 4;
}

export default function DifficultyAnalysis({
  records,
}: Props) {
  const games = Array.from(
    new Set(
      records.map((record) => record.game)
    )
  );

  const difficulties = Array.from(
    new Set(
      records.map((record) => record.difficulty)
    )
  ).sort(
    (a, b) =>
      getDifficultyOrder(a) -
        getDifficultyOrder(b) ||
      a.localeCompare(b)
  );

  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Difficulty Analysis</h2>

          <p>
            Compare game accuracy across difficulty levels.
          </p>
        </div>

        <Layers size={19} />
      </div>

      {records.length > 0 ? (
        <>
          <div className="da-difficulty-scroll">
            <table className="da-difficulty-table">
              <thead>
                <tr>
                  <th>Difficulty</th>

                  {games.map((game) => (
                    <th key={game}>
                      {game}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {difficulties.map((difficulty) => (
                  <tr key={difficulty}>
                    <td className="da-difficulty-name">
                      {difficulty}
                    </td>

                    {games.map((game) => {
                      const record = records.find(
                        (item) =>
                          item.game === game &&
                          item.difficulty ===
                            difficulty
                      );

                      const accuracy =
                        record?.accuracy ?? null;

                      return (
                        <td key={game}>
                          <div
                            className={
                              `da-difficulty-cell ` +
                              getAccuracyTone(accuracy)
                            }
                          >
                            <strong>
                              {accuracy === null
                                ? "—"
                                : `${accuracy.toFixed(1)}%`}
                            </strong>

                            <small>
                              {record
                                ? `${record.sessions} ${
                                    record.sessions === 1
                                      ? "session"
                                      : "sessions"
                                  }`
                                : "No sessions"}
                            </small>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="da-difficulty-legend">
            <span>
              <i className="high" />
              ≥80%
            </span>

            <span>
              <i className="medium" />
              60–79.9%
            </span>

            <span>
              <i className="low" />
              &lt;60%
            </span>

            <span>
              <i className="empty" />
              No data
            </span>
          </div>

          <p className="da-note">
            Consider the number of recorded sessions
            when interpreting accuracy.
          </p>
        </>
      ) : (
        <p className="da-empty">
          No difficulty records available.
        </p>
      )}
    </section>
  );
}