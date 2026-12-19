import { CircleHelp } from "lucide-react";

import type {
  DashboardStatistics,
} from "@/services/dashboardService";

type Props = {
  statistics: DashboardStatistics["quizPerformance"];
};

export default function QuizQuestionsAnalysis({
  statistics,
}: Props) {
  const {
    totalSessions,
    recordedQuestions,
    minQuestionAnswers,
    mostMissedQuestions,
  } = statistics;

  const emptyMessage =
    totalSessions === 0
      ? "No quiz attempts recorded for this period."
      : recordedQuestions === 0
        ? "No valid question-level results available."
        : "No missed questions with sufficient data.";

  return (
    <section className="da-card da-section da-quiz-missed-panel">
      <div className="da-section-header">
        <div>
          <h2>Most Missed Questions</h2>

          <p>
            Questions with the highest incorrect answer rate.
          </p>
        </div>

        <CircleHelp size={19} />
      </div>

      {mostMissedQuestions.length > 0 ? (
        <div className="da-quiz-missed-list">
          {mostMissedQuestions.map((question) => (
            <div
              className="da-quiz-missed-item"
              key={question.id}
            >
              <div className="da-quiz-missed-heading">
                <span>{question.question}</span>

                <strong>
                  {question.incorrectPercentage.toFixed(1)}%
                </strong>
              </div>

              <div
                className="da-bar-track"
                aria-hidden="true"
              >
                <div
                  className="da-bar-fill orange"
                  style={{
                    width: `${question.incorrectPercentage}%`,
                  }}
                />
              </div>

              <small>
                {question.incorrectCount} of{" "}
                {question.totalAnswers} answers incorrect
              </small>
            </div>
          ))}
        </div>
      ) : (
        <p className="da-empty da-quiz-missed-empty">
          {emptyMessage}
        </p>
      )}

      <p className="da-note da-quiz-missed-note">
        Ranked by incorrect answer percentage.
        Questions require at least{" "}
        {minQuestionAnswers} recorded answers.
      </p>
    </section>
  );
}