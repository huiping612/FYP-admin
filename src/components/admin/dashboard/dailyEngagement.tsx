import { DashboardStatistics, DashboardPeriod } from "@/services/dashboardService";
import { Activity } from "lucide-react";
import VerticalBarChart from "./charts/verticalBarChart";

export default function DailyEngagement({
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