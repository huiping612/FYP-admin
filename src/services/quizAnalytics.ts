type RecordData = Record<string, unknown>;

type QuestionStatistics = {
  questionId: string;
  question: string;
  correctCount: number;
  incorrectCount: number;
  totalAnswers: number;
};

const MIN_QUESTION_ANSWERS = 1;
const MAX_DISPLAYED_QUESTIONS = 3;

function countValue(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
    ? value
    : null;
}

function stringValue(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

export function getQuizStatistics(
  sessions: RecordData[]
) {
  const playerAttempts = new Map<string, number>();

  const questionMap = new Map<
    string,
    QuestionStatistics
  >();

  let totalCorrect = 0;
  let totalIncorrect = 0;

  // Process recorded quiz sessions.
  for (const session of sessions) {
    const userId = stringValue(session.userId);

    if (userId) {
      playerAttempts.set(
        userId,
        (playerAttempts.get(userId) ?? 0) + 1
      );
    }

    const correct = countValue(session.correctCount);
    const incorrect = countValue(session.incorrectCount);

    if (
      correct !== null &&
      incorrect !== null &&
      correct + incorrect > 0
    ) {
      totalCorrect += correct;
      totalIncorrect += incorrect;
    }

    if (!Array.isArray(session.answers)) {
      continue;
    }

    const answeredQuestions = new Set<string>();

    // Process individual question results.
    for (const item of session.answers) {
      if (
        !item ||
        typeof item !== "object" ||
        Array.isArray(item)
      ) {
        continue;
      }

      const answer = item as RecordData;

      const questionId = stringValue(answer.questionId);
      const question = stringValue(answer.question);

      if (
        !questionId ||
        !question ||
        typeof answer.isCorrect !== "boolean" ||
        answeredQuestions.has(questionId)
      ) {
        continue;
      }

      answeredQuestions.add(questionId);

      // Keep historical versions of edited questions separate.
      const key = JSON.stringify([
        questionId,
        question,
        answer.options,
        answer.correctAnswerIndex,
      ]);

      const statistics = questionMap.get(key) ?? {
        questionId,
        question,
        correctCount: 0,
        incorrectCount: 0,
        totalAnswers: 0,
      };

      statistics.totalAnswers += 1;

      if (answer.isCorrect) {
        statistics.correctCount += 1;
      } else {
        statistics.incorrectCount += 1;
      }

      questionMap.set(key, statistics);
    }
  }

  // Quiz participation.
  const totalSessions = sessions.length;
  const participatingPlayers = playerAttempts.size;

  const repeatPlayers = Array.from(
    playerAttempts.values()
  ).filter((attempts) => attempts > 1).length;

  const repeatParticipationRate =
    participatingPlayers > 0
      ? (repeatPlayers / participatingPlayers) * 100
      : null;

  // Answer accuracy.
  const totalAnswers = totalCorrect + totalIncorrect;

  const averageAccuracy =
    totalAnswers > 0
      ? (totalCorrect / totalAnswers) * 100
      : null;

  // Rank questions by incorrect answer percentage.
  const mostMissedQuestions = Array.from(
    questionMap.entries()
  )
    .map(([id, statistics]) => ({
      id,
      ...statistics,

      incorrectPercentage:
        (statistics.incorrectCount /
          statistics.totalAnswers) *
        100,
    }))
    .filter(
      (question) =>
        question.totalAnswers >= MIN_QUESTION_ANSWERS &&
        question.incorrectCount > 0
    )
    .sort(
      (a, b) =>
        b.incorrectPercentage - a.incorrectPercentage ||
        b.totalAnswers - a.totalAnswers
    )
    .slice(0, MAX_DISPLAYED_QUESTIONS);

  return {
    totalSessions,
    participatingPlayers,
    repeatPlayers,
    repeatParticipationRate,
    averageAccuracy,
    totalCorrect,
    totalIncorrect,
    totalAnswers,
    recordedQuestions: questionMap.size,
    minQuestionAnswers: MIN_QUESTION_ANSWERS,
    mostMissedQuestions,
  };
}