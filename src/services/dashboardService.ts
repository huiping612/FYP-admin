import "server-only";

import { adminDb } from "@/lib/firebaseAdmin";
import { getCurrentAdmin } from "@/lib/requireAdmin";
import { getQuizStatistics } from "./quizAnalytics";

type RecordData = Record<string, unknown>;

export type DashboardPeriod = "all" | "7" | "30";

type GameSession = {
  userId: string;
  gameTypeId: string;
  startTime: Date | null;
  correctCount: number | null;
  totalCount: number | null;
  totalScore: number | null;
  xpEarned: number | null;
  duration: number | null;
};

type NamedCount = {
  name: string;
  count: number;
};

const DAY_MS = 86400000;
const TIME_ZONE = "Asia/Kuala_Lumpur";
const MAX_DOCUMENTS = 5000;

// =====================================================
// HELPERS
// =====================================================

function numberValue(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
    ? value
    : null;
}

function stringValue(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function toDate(value: unknown): Date | null {
  let result: Date | null = null;

  if (value instanceof Date) {
    result = value;
  } else if (
    value !== null &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    result = value.toDate() as Date;
  } else if (typeof value === "string") {
    result = new Date(value);
  }

  return result && Number.isFinite(result.getTime())
    ? result
    : null;
}

function average(
  values: (number | null)[]
): number | null {
  const valid = values.filter(
    (value): value is number => value !== null
  );

  if (!valid.length) {
    return null;
  }

  return (
    valid.reduce((sum, value) => sum + value, 0) /
    valid.length
  );
}

function uniqueCount(values: string[]): number {
  return new Set(values.filter(Boolean)).size;
}

function dateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  function part(type: string) {
    return parts.find(
      (item) => item.type === type
    )?.value;
  }

  return `${part("year")}-${part("month")}-${part("day")}`;
}

function overallAccuracy(
  sessions: GameSession[]
): number | null {
  let correct = 0;
  let attempts = 0;

  for (const session of sessions) {
    if (
      session.correctCount !== null &&
      session.totalCount !== null &&
      session.totalCount > 0 &&
      session.correctCount <= session.totalCount
    ) {
      correct += session.correctCount;
      attempts += session.totalCount;
    }
  }

  return attempts > 0
    ? (correct / attempts) * 100
    : null;
}

async function loadCollection(collection: string) {
  const snapshot = await adminDb
    .collection(collection)
    .limit(MAX_DOCUMENTS + 1)
    .get();

  if (snapshot.size > MAX_DOCUMENTS) {
    throw new Error(
      `Analytics limit exceeded for ${collection}.`
    );
  }

  return snapshot.docs.map((document) => ({
    id: document.id,
    data: document.data() as RecordData,
  }));
}

function getDisplayName(
  record: RecordData,
  keys: string[],
  fallback: string
): string {
  for (const key of keys) {
    const value = stringValue(record[key]);

    if (value) {
      return value;
    }
  }

  return fallback;
}

function createNameMap(
  records: { id: string; data: RecordData }[],
  keys: string[]
) {
  return new Map(
    records.map((record) => [
      record.id,
      getDisplayName(
        record.data,
        keys,
        record.id
      ),
    ])
  );
}

function countBy(
  ids: string[],
  nameMap: Map<string, string>
): NamedCount[] {
  const counts = new Map<string, number>();

  for (const id of ids) {
    const key = id || "unknown";

    counts.set(
      key,
      (counts.get(key) ?? 0) + 1
    );
  }

  return Array.from(counts.entries())
    .map(([id, count]) => ({
      name:
        nameMap.get(id) ??
        (id === "unknown" ? "Unknown" : id),
      count,
    }))
    .sort((a, b) => b.count - a.count);
}

// =====================================================
// DASHBOARD STATISTICS
// =====================================================

export async function getDashboardStatistics(
  period: DashboardPeriod = "all"
) {
  const admin = await getCurrentAdmin();

  if (!admin) {
    throw new Error("Unauthorized administrator.");
  }

  // ---------------------------------------------------
  // 1. LOAD FIRESTORE COLLECTIONS
  // ---------------------------------------------------

  const [
    users,
    gameRecords,
    scannerRecords,
    dailyActivities,
    userBadges,
    userStreaks,
    gameTypes,
    levels,
    wasteCategories,
    quizRecords,
  ] = await Promise.all([
    loadCollection("users"),
    loadCollection("gameSessions"),
    loadCollection("scannerResults"),
    loadCollection("dailyActivities"),
    loadCollection("userBadges"),
    loadCollection("userStreaks"),
    loadCollection("gameTypes"),
    loadCollection("levels"),
    loadCollection("wasteCategories"),
    loadCollection("quizSessions"),
  ]);

  // ---------------------------------------------------
  // 2. LOOKUP MAPS
  // ---------------------------------------------------

  const gameNames = createNameMap(gameTypes, [
    "gameTypeName",
    "gameName",
    "typeName",
    "gameType",
    "name",
  ]);

  const levelNames = createNameMap(levels, [
    "levelName",
    "name",
  ]);

  const categoryNames = createNameMap(
    wasteCategories,
    ["categoryName", "name"]
  );

  // ---------------------------------------------------
  // 3. DATE FILTER
  // ---------------------------------------------------

  const now = new Date();

  const today = new Date(
    `${dateKey(now)}T00:00:00+08:00`
  );

  const startDate =
    period === "all"
      ? null
      : new Date(
          today.getTime() -
            (Number(period) - 1) * DAY_MS
        );

  function inPeriod(date: Date | null): boolean {
    if (!date) {
      return period === "all";
    }

    if (date.getTime() > now.getTime()) {
      return false;
    }

    if (!startDate) {
      return true;
    }

    return date.getTime() >= startDate.getTime();
  }

  // ---------------------------------------------------
  // 4. PROCESS GAME SESSIONS
  // ---------------------------------------------------

  const allGames: GameSession[] = gameRecords.map(
    ({ data }) => {
      const start = toDate(
        data.startTime ??
          data.timestamp ??
          data.createdAt
      );

      const end = toDate(data.endTime);

      const duration =
        start &&
        end &&
        end.getTime() >= start.getTime()
          ? (end.getTime() - start.getTime()) / 1000
          : null;

      return {
        userId: stringValue(data.userId),
        gameTypeId: stringValue(data.gameTypeId),
        startTime: start,
        correctCount: numberValue(data.correctCount),
        totalCount: numberValue(data.totalCount),
        totalScore: numberValue(data.totalScore),
        xpEarned: numberValue(data.xpEarned),
        duration,
      };
    }
  );

  const games = allGames.filter((game) =>
    inPeriod(game.startTime)
  );

  const scans = scannerRecords.filter(({ data }) =>
    inPeriod(
      toDate(data.scanDate ?? data.timestamp)
    )
  );

  const activities = dailyActivities.filter(({ data }) =>
    inPeriod(toDate(data.activityDate))
  );

  // ---------------------------------------------------
  // 5. QUIZ PERFORMANCE
  // ---------------------------------------------------

  const quizzes = quizRecords
    .filter(({ data }) => {
      const completedAt = toDate(data.endTime);

      return (
        completedAt !== null &&
        inPeriod(completedAt)
      );
    })
    .map(({ data }) => data);

  const quizPerformance = getQuizStatistics(quizzes);

  // ---------------------------------------------------
  // 6. OVERVIEW STATISTICS
  // ---------------------------------------------------

  const activePlayerIds = new Set(
    games
      .map((game) => game.userId)
      .filter(Boolean)
  );

  const earnedBadges = userBadges.filter(({ data }) =>
    inPeriod(toDate(data.unlockDate))
  );

  const uniqueBadges = new Set(
    earnedBadges
      .filter(
        ({ data }) => data.userId && data.badgeId
      )
      .map(({ data }) =>
        JSON.stringify([
          data.userId,
          data.badgeId,
        ])
      )
  );

  const overview = {
    totalUsers: users.length,
    totalSessions: games.length,
    totalScans: scans.length,
    totalQuizzes: quizPerformance.totalSessions,

    averageAccuracy: overallAccuracy(games),

    averageDuration: average(
      games.map((game) => game.duration)
    ),

    totalBadges: uniqueBadges.size,

    activePlayers: users.filter((user) =>
      activePlayerIds.has(user.id)
    ).length,

    averageSessions:
      activePlayerIds.size > 0
        ? games.filter((game) => game.userId).length /
          activePlayerIds.size
        : null,
  };

  // ---------------------------------------------------
  // 7. GAME POPULARITY
  // ---------------------------------------------------

  const gamePopularity = countBy(
    games.map((game) => game.gameTypeId),
    gameNames
  );

  // ---------------------------------------------------
  // 8. GAME PERFORMANCE
  // ---------------------------------------------------

  const gameIds = new Set(
    games.map((game) => game.gameTypeId)
  );

  const gamePerformance = Array.from(gameIds).map(
    (gameId) => {
      const records = games.filter(
        (game) => game.gameTypeId === gameId
      );

      return {
        id: gameId,

        name:
          gameNames.get(gameId) ||
          gameId ||
          "Unknown game",

        sessions: records.length,

        players: uniqueCount(
          records.map((game) => game.userId)
        ),

        accuracy: overallAccuracy(records),

        averageScore: average(
          records.map((game) => game.totalScore)
        ),

        averageDuration: average(
          records.map((game) => game.duration)
        ),

        averageXp: average(
          records.map((game) => game.xpEarned)
        ),
      };
    }
  );

  // ---------------------------------------------------
  // 9. DAILY ENGAGEMENT
  // ---------------------------------------------------

  const dailyMap = new Map<
    string,
    {
      plays: number;
      players: Set<string>;
    }
  >();

  for (const { data } of activities) {
    const date = toDate(data.activityDate);
    const plays = numberValue(data.playedTimes);

    if (!date || plays === null) {
      continue;
    }

    const key = dateKey(date);

    const entry = dailyMap.get(key) ?? {
      plays: 0,
      players: new Set<string>(),
    };

    entry.plays += plays;

    const userId = stringValue(data.userId);

    if (userId) {
      entry.players.add(userId);
    }

    dailyMap.set(key, entry);
  }

  const activityKeys = Array.from(
    dailyMap.keys()
  ).sort();

  const latestKey =
    period === "all"
      ? activityKeys[activityKeys.length - 1]
      : dateKey(today);

  const chartDays = period === "7" ? 7 : 14;

  const activityEnd = latestKey
    ? new Date(`${latestKey}T00:00:00+08:00`)
    : null;

  const dailyEngagement = activityEnd
    ? Array.from(
        { length: chartDays },
        (_, index) => {
          const date = new Date(
            activityEnd.getTime() -
              (chartDays - 1 - index) * DAY_MS
          );

          const key = dateKey(date);
          const activity = dailyMap.get(key);

          return {
            date: key,

            label: date.toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              timeZone: TIME_ZONE,
            }),

            plays: activity?.plays ?? 0,
            players: activity?.players.size ?? 0,
          };
        }
      )
    : [];

  // ---------------------------------------------------
  // 10. PLAYER LEVEL DISTRIBUTION
  // ---------------------------------------------------

  const levelDistribution = levels
    .map(({ id, data }) => ({
      id,
      name: levelNames.get(id) || id,
      level: numberValue(data.level),

      count: users.filter(
        (user) => user.data.currentLevel === id
      ).length,
    }))
    .sort(
      (a, b) =>
        (a.level ?? Infinity) -
        (b.level ?? Infinity)
    );

  const unknownLevelCount = users.filter(
    ({ data }) =>
      !levelNames.has(
        stringValue(data.currentLevel)
      )
  ).length;

  if (unknownLevelCount > 0) {
    levelDistribution.push({
      id: "unknown",
      name: "Unspecified level",
      level: null,
      count: unknownLevelCount,
    });
  }

  // ---------------------------------------------------
  // 11. PLAYER ACHIEVEMENTS
  // ---------------------------------------------------

  const longestStreaks = userStreaks
    .map(({ data }) =>
      numberValue(data.longestStreak)
    )
    .filter(
      (value): value is number =>
        value !== null
    );

  const achievements = {
    averageXp: average(
      users.map(({ data }) =>
        numberValue(data.totalXP)
      )
    ),

    averageLongestStreak: average(
      longestStreaks
    ),

    highestStreak: longestStreaks.length
      ? Math.max(...longestStreaks)
      : null,

    playersWithBadges: uniqueCount(
      earnedBadges
        .filter(({ data }) => data.badgeId)
        .map(({ data }) =>
          stringValue(data.userId)
        )
    ),
  };

  // ---------------------------------------------------
  // 12. SCANNER CATEGORIES
  // ---------------------------------------------------

  const scannerCategories = countBy(
    scans.map(({ data }) =>
      stringValue(data.categoryId)
    ),
    categoryNames
  );

  // ---------------------------------------------------
  // 13. SCANNER CONFIDENCE
  // ---------------------------------------------------

  const confidenceValues = scans
    .map(({ data }) =>
      numberValue(data.confidence)
    )
    .filter(
      (value): value is number =>
        value !== null && value <= 1
    );

  const highConfidence = confidenceValues.filter(
    (value) => value >= 0.7
  ).length;

  const lowConfidence =
    confidenceValues.length - highConfidence;

  const scannerConfidence = {
    averageConfidence: average(
      confidenceValues.map(
        (value) => value * 100
      )
    ),

    highConfidence,
    lowConfidence,

    recordedConfidence:
      confidenceValues.length,

    missingConfidence:
      scans.length - confidenceValues.length,
  };

  // ---------------------------------------------------
  // 14. RETURN STATISTICS
  // ---------------------------------------------------

  return {
    period,
    overview,
    gamePopularity,
    gamePerformance,
    dailyEngagement,
    quizPerformance,
    levelDistribution,
    achievements,
    scannerCategories,
    scannerConfidence,
  };
}

export type DashboardStatistics = Awaited<
  ReturnType<typeof getDashboardStatistics>
>;