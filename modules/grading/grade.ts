import { QuestionType } from "@prisma/client";

export interface GradeableAnswerKey {
  correctOptionId: string | null;
  acceptedAnswers: string[];
  numericalValue: number | null;
  numericalTolerance: number | null;
}

export interface GradeResult {
  isCorrect: boolean | null;
  marksAwarded: number;
  requiresReview: boolean;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Server-side grading engine.
 * Objective question types are graded automatically; subjective types (ESSAY / STRUCTURED)
 * are never blindly awarded full marks and are flagged for marking-scheme review.
 */
export function gradeResponse(params: {
  type: QuestionType;
  maxMarks: number;
  submittedAnswer: unknown;
  answerKey: GradeableAnswerKey | null;
}): GradeResult {
  const { type, maxMarks, submittedAnswer, answerKey } = params;

  if (
    submittedAnswer === null ||
    submittedAnswer === undefined ||
    (typeof submittedAnswer === "string" && submittedAnswer.trim() === "")
  ) {
    return { isCorrect: false, marksAwarded: 0, requiresReview: false };
  }

  if (type === QuestionType.ESSAY || type === QuestionType.STRUCTURED) {
    return {
      isCorrect: null,
      marksAwarded: 0,
      requiresReview: true,
    };
  }

  if (!answerKey) {
    return { isCorrect: null, marksAwarded: 0, requiresReview: true };
  }

  if (type === QuestionType.MCQ || type === QuestionType.TRUE_FALSE) {
    const selected = String(submittedAnswer).trim();
    const isCorrect =
      Boolean(answerKey.correctOptionId) &&
      selected === answerKey.correctOptionId;
    return {
      isCorrect,
      marksAwarded: isCorrect ? maxMarks : 0,
      requiresReview: false,
    };
  }

  if (type === QuestionType.NUMERICAL) {
    const parsed = Number(String(submittedAnswer).replace(/,/g, "").trim());
    if (!Number.isFinite(parsed) || answerKey.numericalValue === null) {
      return { isCorrect: false, marksAwarded: 0, requiresReview: false };
    }
    const tolerance = answerKey.numericalTolerance ?? 0.01;
    const isCorrect = Math.abs(parsed - answerKey.numericalValue) <= tolerance;
    return {
      isCorrect,
      marksAwarded: isCorrect ? maxMarks : 0,
      requiresReview: false,
    };
  }

  // SHORT_ANSWER or FILL_IN_THE_BLANK
  const normalizedSubmitted = normalizeText(String(submittedAnswer));
  const accepted = answerKey.acceptedAnswers.map(normalizeText);
  const isCorrect = accepted.includes(normalizedSubmitted);
  return {
    isCorrect,
    marksAwarded: isCorrect ? maxMarks : 0,
    requiresReview: false,
  };
}
