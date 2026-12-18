import { DashboardStatistics } from "@/services/dashboardService";
import { formatNumber } from "@/utils/dashboardUtils";
import { Target, Award, Flame, TrendingUp } from "lucide-react";

export default function PlayerAchievements({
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
    <section className="da-card da-section da-achievements-panel">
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