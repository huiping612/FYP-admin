import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";

import {
  Gamepad2,
  ScanLine,
  Target,
  Award,
  RefreshCw,
  TrendingUp,
  Flame,
  Layers,
  Activity,
} from "lucide-react";

import { getCurrentAdmin } from "@/lib/requireAdmin";

import {
  getDashboardStatistics,
  type DashboardPeriod,
  type DashboardStatistics,
} from "@/services/dashboardService";

import DashboardStats
  from "@/components/admin/dashboard/dashboardStats";

import VerticalBarChart
  from "@/components/admin/dashboard/verticalBarChart";

import DifficultyAnalysis
  from "@/components/admin/dashboard/difficultyAnalysis";

import "@/styles/dashboard.css";

// =====================================================
// TYPES AND CONSTANTS
// =====================================================

type PageProps = {
  searchParams: Promise<{
    period?: string;
  }>;
};

const COLORS = [
  "#79A477",
  "#D8AD78",
  "#8FAFC5",
  "#A89AC5",
  "#A8BA82",
  "#C6A58F",
];

// =====================================================
// FORMAT HELPERS
// =====================================================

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

function formatImprovement(value: number | null): string {
  if (value === null) return "—";

  return `${value > 0 ? "+" : ""}${value.toFixed(1)} pp`;
}

function getPeriodLabel(period: DashboardPeriod) {
  if (period === "7") return "Last 7 days";
  if (period === "30") return "Last 30 days";

  return "All time";
}

// =====================================================
// HEADER
// =====================================================

function DashboardHeader({
  period,
}: {
  period: DashboardPeriod;
}) {
  const periods = [
    { value: "all", label: "All time" },
    { value: "30", label: "30 days" },
    { value: "7", label: "7 days" },
  ];

  return (
    <header className="da-page-header">
      <div className="da-heading-text">
        <div className="th-kicker">
          YOUR COMMUNITY, WELL MANAGED
        </div>

        <h1 className="th-title">
          Dashboard.
        </h1>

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
          {periods.map(({ value, label }) => (
            <Link
              key={value}
              href={`/dashboard?period=${value}`}
              className={
                period === value ? "active" : ""
              }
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

// =====================================================
// HORIZONTAL BAR
// =====================================================

function AnalyticsBar({
  label,
  value,
  max,
  display,
  tone = "green",
}: {
  label: string;
  value: number;
  max: number;
  display: string;
  tone?: "green" | "orange" | "blue";
}) {
  const width =
    max > 0
      ? Math.max(
          0,
          Math.min(100, (value / max) * 100)
        )
      : 0;

  return (
    <div className="da-bar-row">
      <div className="da-bar-label">
        <span>{label}</span>
        <strong>{display}</strong>
      </div>

      <div className="da-bar-track">
        <div
          className={`da-bar-fill ${tone}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

// =====================================================
// PLAYER ENGAGEMENT
// =====================================================

function PlayerEngagement({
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

// =====================================================
// DAILY PLAYER ENGAGEMENT
// =====================================================

function DailyEngagement({
  records,
  period,
}: {
  records: DashboardStatistics["dailyEngagement"];
  period: DashboardPeriod;
}) {
  const hasActivity = records.some(
    (record) => record.plays > 0
  );

  const description =
    period === "all"
      ? "14 days ending on the latest recorded activity"
      : period === "30"
        ? "Latest 14 days within the selected period"
        : "Last 7 days";

  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Daily Player Engagement</h2>
          <p>{description}</p>
        </div>

        <Activity size={19} />
      </div>

      {hasActivity ? (
        <>
          <VerticalBarChart
            items={records.map((record) => ({
              label: record.label,
              value: record.plays,
            }))}
            unit="games played"
          />

          <div className="da-chart-legend">
            <i />
            Recorded Games Played
          </div>
        </>
      ) : (
        <p className="da-empty">
          No daily activities recorded for this period.
        </p>
      )}
    </section>
  );
}

// =====================================================
// GAME POPULARITY
// =====================================================

function GamePopularity({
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

// =====================================================
// GAME PERFORMANCE
// =====================================================

function GamePerformance({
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

// =====================================================
// LEARNING PERFORMANCE
// =====================================================

function LearningPerformance({
  records,
}: {
  records: DashboardStatistics["learningPerformance"];
}) {
  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Learning Performance</h2>

          <p>
            First and latest comparable gameplay attempts.
          </p>
        </div>

        <TrendingUp size={19} />
      </div>

      {records.map((game) => (
        <div
          className="da-learning-card"
          key={game.id}
        >
          <div className="da-learning-header">
            <strong>{game.name}</strong>

            <span>
              {game.players} players ·{" "}
              {game.comparisons} comparisons
            </span>
          </div>

          {game.improvement !== null ? (
            <>
              <AnalyticsBar
                label="First attempt"
                value={game.firstAccuracy ?? 0}
                max={100}
                display={formatPercent(
                  game.firstAccuracy
                )}
                tone="orange"
              />

              <AnalyticsBar
                label="Latest attempt"
                value={game.latestAccuracy ?? 0}
                max={100}
                display={formatPercent(
                  game.latestAccuracy
                )}
              />

              <div className="da-improvement">
                <span>Performance change</span>

                <strong
                  className={
                    game.improvement > 0
                      ? "positive"
                      : game.improvement < 0
                        ? "negative"
                        : ""
                  }
                >
                  {formatImprovement(
                    game.improvement
                  )}
                </strong>
              </div>
            </>
          ) : (
            <p className="da-empty">
              At least two comparable attempts
              are required.
            </p>
          )}
        </div>
      ))}

      {!records.length && (
        <p className="da-empty">
          No gameplay records available.
        </p>
      )}

      <p className="da-note">
        Compares attempts by the same player,
        game and difficulty.
        Changes are measured in percentage points.
      </p>
    </section>
  );
}

// =====================================================
// PLAYER LEVEL DISTRIBUTION
// =====================================================

function LevelDistribution({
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

// =====================================================
// PLAYER ACHIEVEMENTS
// =====================================================

function PlayerAchievements({
  achievements,
  periodLabel,
}: {
  achievements: DashboardStatistics["achievements"];
  periodLabel: string;
}) {
  const items = [
    {
      label: "Average Player XP",
      value: formatNumber(
        achievements.averageXp
      ),
      note: "Current profiles",
      icon: Target,
      tone: "green",
    },
    {
      label: "Players Earning Badges",
      value: achievements.playersWithBadges,
      note: periodLabel,
      icon: Award,
      tone: "orange",
    },
    {
      label: "Average Longest Streak",
      value: formatNumber(
        achievements.averageLongestStreak
      ),
      note: "Days · all time",
      icon: Flame,
      tone: "orange",
    },
    {
      label: "Highest Recorded Streak",
      value: formatNumber(
        achievements.highestStreak
      ),
      note: "Days · all time",
      icon: TrendingUp,
      tone: "green",
    },
  ];

  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Player Achievements</h2>

          <p>XP, badges and activity streaks.</p>
        </div>

        <Award size={19} />
      </div>

      <div className="da-achievement-grid">
        {items.map(
          ({ label, value, note, icon: Icon, tone }) => (
            <div
              className="da-achievement"
              key={label}
            >
              <div className={`da-icon ${tone}`}>
                <Icon size={19} />
              </div>

              <span>{label}</span>
              <strong>{value}</strong>
              <small>{note}</small>
            </div>
          )
        )}
      </div>
    </section>
  );
}

// =====================================================
// SCANNER CATEGORY DISTRIBUTION
// =====================================================

function ScannerCategories({
  records,
  totalScans,
}: {
  records: DashboardStatistics["scannerCategories"];
  totalScans: number;
}) {
  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Most Scanned Waste Categories</h2>

          <p>
            Distribution of recorded scanner results.
          </p>
        </div>

        <ScanLine size={19} />
      </div>

      <div className="da-chart-summary">
        <div>
          <span>Total scans</span>
          <strong>{totalScans}</strong>
        </div>

        <div>
          <span>Most scanned category</span>

          <strong className="da-summary-category">
            {records[0]?.name ?? "—"}
          </strong>
        </div>
      </div>

      <VerticalBarChart
        items={records.map((item, index) => ({
          label: item.name,
          value: item.count,
          color: COLORS[index % COLORS.length],
        }))}
        unit="scans"
      />

      <div className="da-chart-legend">
        Number of recorded scans
      </div>
    </section>
  );
}

// =====================================================
// SCANNER CONFIDENCE
// =====================================================

function ScannerConfidence({
  statistics,
}: {
  statistics: DashboardStatistics["scannerConfidence"];
}) {
  return (
    <section className="da-card da-section">
      <div className="da-section-header">
        <div>
          <h2>Scanner Confidence</h2>

          <p>
            Recognition confidence from saved results.
          </p>
        </div>

        <Target size={19} />
      </div>

      <div className="da-confidence-display">
        <strong>
          {formatPercent(
            statistics.averageConfidence
          )}
        </strong>

        <span>Average confidence</span>
      </div>

      <AnalyticsBar
        label="High confidence (≥70%)"
        value={statistics.highConfidence}
        max={statistics.recordedConfidence}
        display={`${statistics.highConfidence} scans`}
      />

      <AnalyticsBar
        label="Low confidence (<70%)"
        value={statistics.lowConfidence}
        max={statistics.recordedConfidence}
        display={`${statistics.lowConfidence} scans`}
        tone="orange"
      />

      <p className="da-note">
        {statistics.recordedConfidence} results
        contain valid confidence values.
      </p>

      {statistics.missingConfidence > 0 && (
        <p className="da-note">
          {statistics.missingConfidence} results
          have missing or invalid confidence values.
        </p>
      )}

      <p className="da-note">
        Recognition confidence is not verified
        classification accuracy.
      </p>
    </section>
  );
}

// =====================================================
// MAIN DASHBOARD
// =====================================================

async function DashboardData({
  searchParams,
}: PageProps) {
  await connection();

  const admin = await getCurrentAdmin();

  if (!admin) {
    redirect("/");
  }

  const params = await searchParams;

  const period: DashboardPeriod =
    params.period === "7" ||
    params.period === "30"
      ? params.period
      : "all";

  const periodLabel = getPeriodLabel(period);

  let data: DashboardStatistics;

  try {
    data = await getDashboardStatistics(period);
  } catch (error) {
    console.error(
      "Dashboard loading failed:",
      error
    );

    return (
      <div className="da-error">
        <h2>Unable to load dashboard statistics</h2>

        <p>
          Check the Firebase connection and server
          logs, then try again.
        </p>

        <a
          href={`/dashboard?period=${period}`}
          className="da-refresh"
        >
          <RefreshCw size={15} />
          Try again
        </a>
      </div>
    );
  }

  return (
    <div className="da-dashboard">
      <DashboardHeader period={period} />

      <DashboardStats
        overview={data.overview}
        periodLabel={periodLabel}
      />

      <PlayerEngagement
        overview={data.overview}
        periodLabel={periodLabel}
      />

      <div className="da-grid">
        <DailyEngagement
          records={data.dailyEngagement}
          period={period}
        />

        <GamePopularity
          records={data.gamePopularity}
        />
      </div>

      <GamePerformance
        records={data.gamePerformance}
      />

      <div className="da-grid">
        <LearningPerformance
          records={data.learningPerformance}
        />

        <DifficultyAnalysis
          records={data.difficultyPerformance}
        />
      </div>

      <div className="da-grid">
        <LevelDistribution
          records={data.levelDistribution}
          totalUsers={data.overview.totalUsers}
        />

        <PlayerAchievements
          achievements={data.achievements}
          periodLabel={periodLabel}
        />
      </div>

      <div className="da-grid">
        <ScannerCategories
          records={data.scannerCategories}
          totalScans={data.overview.totalScans}
        />

        <ScannerConfidence
          statistics={data.scannerConfidence}
        />
      </div>

      <div className="da-data-note">
        <span className="da-live-dot" />

        Statistics calculated from Firebase records.
        Registered player totals, current levels, XP
        and historical streaks are displayed across
        all time. Other statistics follow the
        selected period.
      </div>
    </div>
  );
}

// =====================================================
// PAGE EXPORT
// =====================================================

export default function DashboardPage({
  searchParams,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="da-loading">
          Loading dashboard statistics...
        </div>
      }
    >
      <DashboardData searchParams={searchParams} />
    </Suspense>
  );
}