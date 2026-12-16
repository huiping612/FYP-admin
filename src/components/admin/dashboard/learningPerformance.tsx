import { TrendingUp } from "lucide-react";

import type {
  DashboardStatistics,
} from "@/services/dashboardService";

type Props = {
  records: DashboardStatistics["learningPerformance"];
};

const SCALE = [0, 25, 50, 75, 100];

// =====================================================
// FORMAT HELPERS
// =====================================================

function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

function formatImprovement(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)} pp`;
}

function getImprovementTone(value: number): string {
  if (value > 0) return "positive";
  if (value < 0) return "negative";

  return "neutral";
}

function clampPercentage(value: number): number {
  return Math.max(0, Math.min(100, value));
}

// =====================================================
// LEARNING PERFORMANCE
// =====================================================

export default function LearningPerformance({
  records,
}: Props) {
  const improvedGames = records
    .filter(
      (game) =>
        game.improvement !== null &&
        game.improvement > 0
    )
    .sort(
      (a, b) =>
        (b.improvement ?? 0) -
        (a.improvement ?? 0)
    );

  const bestImprovement = improvedGames[0];

  return (
    <section className="da-card da-section da-performance-panel">
      {/* Section header */}
      <div className="da-section-header">
        <div>
          <h2>Learning Performance</h2>

          <p>
            Accuracy changes between first and latest attempts.
          </p>
        </div>

        <TrendingUp size={19} />
      </div>

      {records.length > 0 ? (
        <>
          {/* Chart legend */}
          <div className="da-learning-legend">
            <span>
              <i className="da-first-dot" />
              First attempt
            </span>

            <span>
              <i className="da-latest-dot" />
              Latest attempt
            </span>
          </div>

          {/* Game comparisons */}
          <div className="da-learning-list">
            {records.map((game) => {
              const first = game.firstAccuracy;
              const latest = game.latestAccuracy;
              const improvement = game.improvement;

              const hasData =
                first !== null &&
                latest !== null &&
                improvement !== null;

              return (
                <div
                  className="da-comparison-row"
                  key={game.id}
                >
                  {/* Game name and improvement */}
                  <div className="da-comparison-header">
                    <div>
                      <h3>{game.name}</h3>

                      <span className="da-comparison-meta">
                        {game.players}{" "}
                        {game.players === 1
                          ? "player"
                          : "players"}
                        {" · "}
                        {game.comparisons}{" "}
                        {game.comparisons === 1
                          ? "comparison"
                          : "comparisons"}
                      </span>
                    </div>

                    {improvement !== null && (
                      <span
                        className={
                          `da-change-badge ` +
                          getImprovementTone(improvement)
                        }
                      >
                        {formatImprovement(improvement)}
                      </span>
                    )}
                  </div>

                  {hasData ? (
                    <>
                      {/* Direct accuracy values */}
                      <div className="da-comparison-values">
                        <div className="da-attempt first">
                          <span>First attempt</span>

                          <strong>
                            {formatPercent(first)}
                          </strong>
                        </div>

                        <div className="da-comparison-arrow">
                          →
                        </div>

                        <div className="da-attempt latest">
                          <span>Latest attempt</span>

                          <strong>
                            {formatPercent(latest)}
                          </strong>
                        </div>
                      </div>

                      {/* Dumbbell chart */}
                      <div
                        className="da-dumbbell"
                        aria-hidden="true"
                      >
                        <div className="da-dumbbell-track">
                          {/* Connecting line */}
                          <div
                            className={
                              `da-dumbbell-line ` +
                              getImprovementTone(improvement)
                            }
                            style={{
                              left: `${
                                Math.min(
                                  clampPercentage(first),
                                  clampPercentage(latest)
                                )
                              }%`,

                              width: `${
                                Math.abs(
                                  clampPercentage(latest) -
                                  clampPercentage(first)
                                )
                              }%`,
                            }}
                          />

                          {/* First attempt point */}
                          <span
                            className="da-dumbbell-point first"
                            style={{
                              left: `${
                                clampPercentage(first)
                              }%`,
                            }}
                          />

                          {/* Latest attempt point */}
                          <span
                            className="da-dumbbell-point latest"
                            style={{
                              left: `${
                                clampPercentage(latest)
                              }%`,
                            }}
                          />
                        </div>

                        {/* Percentage scale */}
                        <div className="da-dumbbell-scale">
                          {SCALE.map((value) => (
                            <span key={value}>
                              {value}%
                            </span>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="da-empty">
                      At least two comparable attempts
                      are required.
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Dynamic insight */}
          {bestImprovement && (
            <div className="da-chart-insight">
              <TrendingUp size={17} />

              <p>
                <strong>
                  {bestImprovement.name}
                </strong>{" "}
                recorded the largest observed improvement
                of{" "}
                <strong>
                  {formatImprovement(
                    bestImprovement.improvement ?? 0
                  )}
                </strong>.
              </p>
            </div>
          )}

          <p className="da-note">
            Compares attempts by the same player, game and
            difficulty. Changes are measured in percentage
            points (pp).
          </p>
        </>
      ) : (
        <p className="da-empty">
          No comparable gameplay attempts available.
        </p>
      )}
    </section>
  );
}