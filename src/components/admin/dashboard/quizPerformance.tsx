import { ClipboardList } from "lucide-react";

import type {
  DashboardStatistics,
} from "@/services/dashboardService";

type Props = {
  statistics: DashboardStatistics["quizPerformance"];
};

function formatNumber(value: number): string {
  return value.toLocaleString("en-MY");
}

function formatPercent(value: number | null): string {
  return value === null
    ? "—"
    : `${value.toFixed(1)}%`;
}

export default function QuizPerformance({
  statistics,
}: Props) {
  const {
    totalSessions,
    participatingPlayers,
    averageAccuracy,
    repeatPlayers,
    repeatParticipationRate,
  } = statistics;

  const metrics = [
    {
      label: "Quiz Attempts",
      value: formatNumber(totalSessions),
      note: "Submitted quiz sessions",
    },
    {
      label: "Participating Players",
      value: formatNumber(participatingPlayers),
      note: "Unique quiz players",
    },
    {
      label: "Answer Accuracy",
      value: formatPercent(averageAccuracy),
      note: "Correct answers / valid answers",
    },
    {
      label: "Repeat Participation Rate",
      value: formatPercent(repeatParticipationRate),
      note:
        participatingPlayers > 0
          ? `${repeatPlayers} of ${participatingPlayers} players`
          : "No participating players",
    },
  ];

  return (
    <section className="da-card da-section da-quiz-kpi-panel">
      <div className="da-section-header">
        <div>
          <h2>Quiz Performance</h2>

          <p>
            Quiz participation and answer accuracy.
          </p>
        </div>

        <ClipboardList size={19} />
      </div>

      <div className="da-quiz-kpi-grid">
        {metrics.map(({ label, value, note }) => (
          <div
            className="da-quiz-kpi"
            key={label}
          >
            <span>{label}</span>

            <strong>{value}</strong>

            <small>{note}</small>
          </div>
        ))}
      </div>
    </section>
  );
}