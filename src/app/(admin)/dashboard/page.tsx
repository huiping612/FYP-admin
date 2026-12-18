import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { getCurrentAdmin } from "@/lib/requireAdmin";

import {
  getDashboardStatistics,
  type DashboardPeriod,
  type DashboardStatistics,
} from "@/services/dashboardService";

import { getPeriodLabel } from "@/utils/dashboardUtils";

import DashboardHeader from "@/components/admin/dashboard/dashboardHeader";
import DashboardStats from "@/components/admin/dashboard/dashboardStats";
import PlayerEngagement from "@/components/admin/dashboard/playerEngagement";
import DailyEngagement from "@/components/admin/dashboard/dailyEngagement";
import GamePopularity from "@/components/admin/dashboard/gamePopularity";
import GamePerformance from "@/components/admin/dashboard/gamePerformance";
import LearningPerformance from "@/components/admin/dashboard/learningPerformance";
import DifficultyAnalysis from "@/components/admin/dashboard/difficultyAnalysis";
import LevelDistribution from "@/components/admin/dashboard/levelDistribution";
import PlayerAchievements from "@/components/admin/dashboard/playerAchievements";
import ScannerCategories from "@/components/admin/dashboard/scannerCategories";
import ScannerConfidence from "@/components/admin/dashboard/scannerConfidence";

import "@/styles/dashboard.css";

type PageProps = {
  searchParams: Promise<{
    period?: string;
  }>;
};

// Verify administrator access and retrieve dashboard statistics.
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
    params.period === "7" || params.period === "30"
      ? params.period
      : "all";

  const periodLabel = getPeriodLabel(period);

  let data: DashboardStatistics;

  try {
    data = await getDashboardStatistics(period);
  } catch (error) {
    console.error("Dashboard loading failed:", error);

    return (
      <div className="da-error">
        <h2>Unable to load dashboard statistics</h2>

        <p>
          Check the Firebase connection and server logs,
          then try again.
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

      {/* Gameplay activity */}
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

      {/* Learning analytics */}
      <div className="da-grid">
        <LearningPerformance
          records={data.learningPerformance}
        />

        <DifficultyAnalysis
          records={data.difficultyPerformance}
        />
      </div>

      {/* Player progression */}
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

      {/* Waste scanner statistics */}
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
        all time. Other statistics follow the selected
        period.
      </div>
    </div>
  );
}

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