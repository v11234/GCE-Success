import { describe, expect, it } from "vitest";
import { QuestionType } from "@prisma/client";
import { gradeResponse } from "@/modules/grading/grade";

describe("gradeResponse", () => {
  it("grades MCQ correctly", () => {
    const ok = gradeResponse({
      type: QuestionType.MCQ,
      maxMarks: 2,
      submittedAnswer: "opt_b",
      answerKey: {
        correctOptionId: "opt_b",
        acceptedAnswers: [],
        numericalValue: null,
        numericalTolerance: null,
      },
    });
    expect(ok).toEqual({ isCorrect: true, marksAwarded: 2, requiresReview: false });

    const wrong = gradeResponse({
      type: QuestionType.MCQ,
      maxMarks: 2,
      submittedAnswer: "opt_a",
      answerKey: {
        correctOptionId: "opt_b",
        acceptedAnswers: [],
        numericalValue: null,
        numericalTolerance: null,
      },
    });
    expect(wrong).toEqual({ isCorrect: false, marksAwarded: 0, requiresReview: false });
  });

  it("grades NUMERICAL within tolerance", () => {
    const res = gradeResponse({
      type: QuestionType.NUMERICAL,
      maxMarks: 3,
      submittedAnswer: "9.81",
      answerKey: {
        correctOptionId: null,
        acceptedAnswers: [],
        numericalValue: 9.8,
        numericalTolerance: 0.05,
      },
    });
    expect(res).toEqual({ isCorrect: true, marksAwarded: 3, requiresReview: false });
  });

  it("grades SHORT_ANSWER case-insensitively", () => {
    const res = gradeResponse({
      type: QuestionType.SHORT_ANSWER,
      maxMarks: 2,
      submittedAnswer: "  Osmosis ",
      answerKey: {
        correctOptionId: null,
        acceptedAnswers: ["osmosis", "diffusion of water"],
        numericalValue: null,
        numericalTolerance: null,
      },
    });
    expect(res).toEqual({ isCorrect: true, marksAwarded: 2, requiresReview: false });
  });

  it("never auto-awards marks to ESSAY questions", () => {
    const res = gradeResponse({
      type: QuestionType.ESSAY,
      maxMarks: 15,
      submittedAnswer: "Detailed essay answer...",
      answerKey: {
        correctOptionId: null,
        acceptedAnswers: [],
        numericalValue: null,
        numericalTolerance: null,
      },
    });
    expect(res).toEqual({ isCorrect: null, marksAwarded: 0, requiresReview: true });
  });
});
