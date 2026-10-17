import { Suspense } from "react";
import { connection } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { COLLECTIONS } from "@/config/collections";

import {
  DAY_MS,
  toDate,
  timeLabel,
  getGameName,
} from "@/utils/dateUtils";

import {
  Users,
  Gamepad2,
  ScanLine,
  Target,
  Activity,
  Leaf,
  RefreshCw,
} from "lucide-react";

// =====================================================
// CONSTANTS
// =====================================================

const MAX_RECENT_DOCS = 1000;
const CHART_DAYS = 7;
const RECENT_ACTIVITY_LIMIT = 5;
const TIME_ZONE = "Asia/Kuala_Lumpur";

// =====================================================
// TYPES
// =====================================================

type ActivityItem = {
  id: string;
  title: string;
  subtitle: string;
  time: Date;
  kind: "game" | "scan";
};

type ChartDay = {
  key: string;
  label: string;
  games: number;
  scans: number;
};

// =====================================================
// HELPER FUNCTIONS
// =====================================================

// Generate YYYY-MM-DD using Malaysia timezone
function malaysiaDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Create chart days based on Malaysia calendar dates
function createChartDays(now: Date): ChartDay[] {
  const todayKey = malaysiaDateKey(now);

  // Anchor at Malaysia midnight, represented as UTC.
  // Malaysia is UTC+8 and does not observe DST.
  const todayMalaysiaMidnight =
    new Date(`${todayKey}T00:00:00+08:00`);

  return Array.from({ length: CHART_DAYS }, (_, index) => {
    const date = new Date(
      todayMalaysiaMidnight.getTime() -
        (CHART_DAYS - 1 - index) * DAY_MS
    );

    return {
      key: malaysiaDateKey(date),
      label: date.toLocaleDateString("en-US", {
        weekday: "short",
        timeZone: TIME_ZONE,
      }),
      games: 0,
      scans: 0,
    };
  });
}

// =====================================================
// DASHBOARD DATA
// =====================================================

async function DashboardData() {
  await connection();

  // ---------------------------------------------------
  // 1. LOAD TOTAL COUNTS
  // ---------------------------------------------------

  let counts: number[];

  try {
    const collections = [
      COLLECTIONS.USERS,
      COLLECTIONS.GAME_SESSIONS,
      COLLECTIONS.SCANNER_RESULTS,
    ];

    counts = await Promise.all(
      collections.map(async (collection) => {
        const snapshot = await adminDb
          .collection(collection)
          .count()
          .get();

        return snapshot.data().count;
      })
    );
  } catch (error) {
    console.error("Dashboard totals failed:", error);

    return (
      <p className="th-error">
        Unable to load Firestore statistics. Check your
        server logs and Firebase Admin credentials.
      </p>
    );
  }

  // ---------------------------------------------------
  // 2. LOAD RECENT GAME AND SCANNER RECORDS
  // ---------------------------------------------------

  let games: FirebaseFirestore.QueryDocumentSnapshot[] = [];
  let scans: FirebaseFirestore.QueryDocumentSnapshot[] = [];
  let recentLoadError = false;

  try {
    const [gameSnapshot, scanSnapshot] = await Promise.all([
      adminDb
        .collection(COLLECTIONS.GAME_SESSIONS)
        .orderBy("timestamp", "desc")
        .limit(MAX_RECENT_DOCS)
        .get(),

      adminDb
        .collection(COLLECTIONS.SCANNER_RESULTS)
        .orderBy("timestamp", "desc")
        .limit(MAX_RECENT_DOCS)
        .get(),
    ]);

    games = gameSnapshot.docs;
    scans = scanSnapshot.docs;
  } catch (error) {
    console.error("Dashboard recent records failed:", error);
    recentLoadError = true;
  }

  // ---------------------------------------------------
  // 3. PREPARE CHART DATA
  // ---------------------------------------------------

  const now = Date.now();
  const currentDate = new Date(now);

  const last24Hours = now - DAY_MS;

  const days = createChartDays(currentDate);

  const daysByKey = new Map(
    days.map((day) => [day.key, day])
  );

  const popularity: Record<string, number> = {
    "Waste Sorting": 0,
    "Clean Up": 0,
    "Waste Match": 0,
  };

  const recent: ActivityItem[] = [];

  let last24Games = 0;
  let last24Scans = 0;

  // ---------------------------------------------------
  // 4. PROCESS GAME SESSIONS
  // ---------------------------------------------------

  for (const document of games) {
    const record = document.data();

    const time = toDate(
      record.timestamp ??
        record.createdAt ??
        record.playedAt ??
        record.startTime
    );

    if (!time) continue;

    const timestamp = time.getTime();

    const name = getGameName(
      record.gameType ??
        record.gameName ??
        record.game
    );

    if (
      timestamp >= last24Hours &&
      timestamp <= now
    ) {
      last24Games++;
    }

    if (timestamp <= now) {
      const chartDay = daysByKey.get(
        malaysiaDateKey(time)
      );

      if (chartDay) {
        chartDay.games++;

        if (name in popularity) {
          popularity[name]++;
        }
      }
    }

    recent.push({
      id: `game-${document.id}`,
      title: `${name} game session`,
      subtitle: "Game session",
      time,
      kind: "game",
    });
  }

  // ---------------------------------------------------
  // 5. PROCESS SCANNER RECORDS
  // ---------------------------------------------------

  for (const document of scans) {
    const record = document.data();

    const time = toDate(
      record.timestamp ?? record.createdAt
    );

    if (!time) continue;

    const timestamp = time.getTime();

    if (
      timestamp >= last24Hours &&
      timestamp <= now
    ) {
      last24Scans++;
    }

    if (timestamp <= now) {
      const chartDay = daysByKey.get(
        malaysiaDateKey(time)
      );

      if (chartDay) {
        chartDay.scans++;
      }
    }

    recent.push({
      id: `scan-${document.id}`,
      title: `Waste scanned: ${String(
        record.categoryName ?? "Unknown"
      )}`,
      subtitle: "Waste scanner",
      time,
      kind: "scan",
    });
  }

  // ---------------------------------------------------
  // 6. CALCULATE STATISTICS
  // ---------------------------------------------------

  const maxBar = Math.max(
    1,
    ...days.flatMap((day) => [
      day.games,
      day.scans,
    ])
  );

  const totalPopular = Object.values(popularity).reduce(
    (sum, count) => sum + count,
    0
  );

  const recentActivities = recent
    .sort(
      (a, b) =>
        b.time.getTime() - a.time.getTime()
    )
    .slice(0, RECENT_ACTIVITY_LIMIT);

  const statCards = [
    {
      label: "Total users",
      value: counts[0].toLocaleString(),
      icon: Users,
      tone: "green",
      note: "Registered players",
    },
    {
      label: "Total game sessions",
      value: counts[1].toLocaleString(),
      icon: Gamepad2,
      tone: "blue",
      note: "All recorded sessions",
    },
    {
      label: "Total waste scans",
      value: counts[2].toLocaleString(),
      icon: ScanLine,
      tone: "orange",
      note: "All recorded scans",
    },
    {
      label: "Scan accuracy",
      value: "N/A",
      icon: Target,
      tone: "purple",
      note: "Needs verified scan outcomes",
    },
  ];

  // =====================================================
  // DASHBOARD UI
  // =====================================================

  return (
    <>
      {/* PAGE HEADER */}

      <div className="th-kicker">
        YOUR COMMUNITY AT A GLANCE
      </div>

      <div className="th-page-heading">
        <div>
          <h1 className="th-title">
            Dashboard.
          </h1>

          <p className="th-subtitle">
            A clear view of your community and
            what&apos;s happening in Trash Hunt.
          </p>
        </div>

        <a
          href="/dashboard"
          className="th-refresh"
        >
          <RefreshCw size={14} />
          Refresh
        </a>
      </div>

      {/* STATISTICS CARDS */}

      <div className="th-stats">
        {statCards.map(
          ({ label, value, icon: Icon, tone, note }) => (
            <div
              className="th-card th-stat"
              key={label}
            >
              <div className="th-stat-top">
                <span>{label}</span>

                <span
                  className={`th-stat-icon ${tone}`}
                >
                  <Icon size={20} />
                </span>
              </div>

              <strong>{value}</strong>
              <small>{note}</small>
            </div>
          )
        )}
      </div>

      {/* CURRENT ACTIVITY */}

      <section className="th-green-box th-now">
        <div>
          <div className="th-kicker">
            <Activity size={13} />
            ACTIVITY PREVIEW
          </div>

          <h2>Happening now</h2>

          <p>
            Recorded activity from the loaded sample.
          </p>
        </div>

        <div className="th-now-metric">
          <span>Game sessions</span>
          <strong>{last24Games}</strong>
          <small>Past 24 hours · sampled</small>
        </div>

        <div className="th-now-metric">
          <span>Waste scans</span>
          <strong>{last24Scans}</strong>
          <small>Past 24 hours · sampled</small>
        </div>
      </section>

      {/* CHARTS */}

      <div className="th-grid">
        {/* COMMUNITY ACTIVITY */}

        <section className="th-card th-section">
          <div className="th-card-heading">
            <div>
              <h2>Community activity</h2>
              <p>
                Game sessions and waste scans
              </p>
            </div>

            <span className="th-period">
              Past 7 days
            </span>
          </div>

          <div className="th-chart">
            {days.map((day) => (
              <div
                className="th-day"
                key={day.key}
              >
                <div className="th-bars">
                  <div
                    className="th-bar"
                    style={{
                      height: `${
                        (day.games / maxBar) * 100
                      }%`,
                    }}
                    title={`${day.games} game sessions`}
                  />

                  <div
                    className="th-bar scan"
                    style={{
                      height: `${
                        (day.scans / maxBar) * 100
                      }%`,
                    }}
                    title={`${day.scans} waste scans`}
                  />
                </div>

                <span>{day.label}</span>
              </div>
            ))}
          </div>

          <div className="th-legend">
            <span>
              <i className="th-dot" />
              Game sessions
            </span>

            <span>
              <i className="th-dot scan" />
              Waste scans
            </span>
          </div>
        </section>

        {/* GAME POPULARITY */}

        <section className="th-card th-section">
          <div className="th-card-heading">
            <div>
              <h2>Game popularity</h2>
              <p>
                Sessions by game · past 7 days
              </p>
            </div>

            <Gamepad2
              size={18}
              className="th-soft-icon"
            />
          </div>

          <div className="th-popularity">
            {Object.entries(popularity).map(
              ([name, count], index) => {
                const percentage = totalPopular
                  ? Math.round(
                      (count / totalPopular) * 100
                    )
                  : 0;

                return (
                  <div key={name}>
                    <div className="th-pop">
                      <span>
                        <span
                          className={`th-game-symbol game-${index}`}
                        >
                          {index === 0
                            ? "♻"
                            : index === 1
                            ? "✦"
                            : "◇"}
                        </span>

                        {name}
                      </span>

                      <strong>
                        {percentage}%
                      </strong>
                    </div>

                    <div className="th-progress">
                      <div
                        className={`progress-${index}`}
                        style={{
                          width: `${percentage}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </section>
      </div>

      {/* RECENT ACTIVITY AND ENGAGEMENT */}

      <div className="th-grid">
        {/* RECENT ACTIVITY */}

        <section className="th-card th-section">
          <div className="th-card-heading">
            <div>
              <h2>Recent activity</h2>
              <p>
                Latest recorded sessions and scans
              </p>
            </div>

            <Activity
              size={18}
              className="th-soft-icon"
            />
          </div>

          {recentActivities.map((item) => (
            <div
              className="th-recent"
              key={item.id}
            >
              <span
                className={`th-activity-icon ${item.kind}`}
              >
                {item.kind === "game" ? (
                  <Gamepad2 size={16} />
                ) : (
                  <ScanLine size={16} />
                )}
              </span>

              <div>
                <strong>{item.title}</strong>
                <small>{item.subtitle}</small>
              </div>

              <time>
                {timeLabel(item.time)}
              </time>
            </div>
          ))}

          {recentActivities.length === 0 && (
            <p className="th-empty">
              {recentLoadError
                ? "Unable to load recent activity."
                : "No recent activity found."}
            </p>
          )}
        </section>

        {/* COMMUNITY ENGAGEMENT */}

        <section className="th-green-box th-engagement">
          <div className="th-kicker">
            <Leaf size={14} />
            COMMUNITY ENGAGEMENT
          </div>

          <h2>
            A little play.
            <br />
            A lasting impact.
          </h2>

          <strong>
            {counts[0].toLocaleString()}
            <span> registered players</span>
          </strong>

          <p>
            Learning better habits,
            one game at a time.
          </p>

          <div className="th-engagement-footer">
            <span className="th-header-dot" />
            Community statistics from Firestore
          </div>
        </section>
      </div>

      {/* DATA NOTICE */}

      <p className="th-sample-note">
        Activity charts, popularity and recent activity
        use up to {MAX_RECENT_DOCS.toLocaleString()} fetched
        documents per collection. They may be incomplete
        when collections are larger; total cards use
        Firestore aggregate counts.
      </p>
    </>
  );
}

// =====================================================
// PAGE EXPORT
// =====================================================

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <DashboardData />
    </Suspense>
  );
}
