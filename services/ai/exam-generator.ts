import { DifficultyLevel } from "@prisma/client";
import { getServerEnv, getServiceStatus } from "@/lib/env";
import {
  buildSignedCloudinaryDownloadUrl,
  parseCloudinaryUrl,
} from "@/services/storage/cloudinary";

export interface GeneratedMcqQuestion {
  statementMd: string;
  marks: number;
  options: { label: "A" | "B" | "C" | "D"; contentMd: string }[];
  correctLabel: "A" | "B" | "C" | "D";
  explanationMd: string;
}

export interface GeneratedStructuredQuestion {
  statementMd: string;
  marks: number;
  markingSchemeMd: string;
  explanationMd: string;
}

export interface GeneratedGcePracticeExam {
  mcqs: GeneratedMcqQuestion[];
  structured: GeneratedStructuredQuestion[];
}

const MAX_INLINE_PDF_BYTES = 4 * 1024 * 1024; // 4 MB cap for fast multimodal Gemini study

async function fetchUploadedPdfAsBase64(url: string): Promise<string | null> {
  try {
    let res = await fetch(url, { cache: "no-store" });
    if ((res.status === 401 || res.status === 403) && url.includes("res.cloudinary.com")) {
      const parsed = parseCloudinaryUrl(url);
      if (parsed) {
        const signed = buildSignedCloudinaryDownloadUrl(parsed);
        if (signed) {
          res = await fetch(signed, { cache: "no-store" });
        }
      }
    }
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > MAX_INLINE_PDF_BYTES) {
      return null;
    }
    return Buffer.from(buf).toString("base64");
  } catch {
    return null;
  }
}

/**
 * Generates typical Cameroon GCE Ordinary/Advanced Level practice questions
 * (Section A: MCQ + Section B: Structured) by studying uploaded past papers
 * for the subject along with the Cameroon GCE syllabus.
 */
export async function generateGcePracticeExam(params: {
  examLevelName: string;
  subjectName: string;
  subjectCode: string;
  topicNames: string[];
  difficulty: DifficultyLevel;
  mcqCount: number;
  structuredCount: number;
  uploadedPastPapers: {
    title: string;
    year: number;
    paperNumber: string;
    description: string | null;
    paperFileKey: string | null;
  }[];
}): Promise<
  | { ok: true; exam: GeneratedGcePracticeExam; studiedPdfCount: number }
  | { ok: false; error: string }
> {
  const services = getServiceStatus();
  if (!services.gemini) {
    return {
      ok: false,
      error:
        "Gemini AI is not configured. Add GEMINI_API_KEY to .env to generate AI GCE practice exams.",
    };
  }

  const env = getServerEnv();
  const model = env.GEMINI_MODEL || "gemini-2.5-flash";

  // Try to attach up to 1 uploaded past paper PDF directly so Gemini studies its real style/format
  let studiedPdfBase64: string | null = null;
  for (const paper of params.uploadedPastPapers) {
    if (paper.paperFileKey) {
      studiedPdfBase64 = await fetchUploadedPdfAsBase64(paper.paperFileKey);
      if (studiedPdfBase64) break;
    }
  }

  const pastPaperSummary =
    params.uploadedPastPapers.length > 0
      ? params.uploadedPastPapers
          .map(
            (p) =>
              `- ${p.title} (${p.year}, ${p.paperNumber})${p.description ? `: ${p.description}` : ""}`,
          )
          .join("\n")
      : "No past paper PDFs uploaded for this subject yet — rely on authentic Cameroon GCE syllabus conventions.";

  const promptText = [
    `You are an expert Cameroon GCE ${params.examLevelName} examiner and curriculum specialist for ${params.subjectName} (Subject Code: ${params.subjectCode}).`,
    `Study the attached past paper (if provided) and the uploaded past paper list below, combined with standard Cameroon GCE Board syllabus style, to generate a realistic, original GCE practice examination.`,
    ``,
    `Uploaded past papers in the system for this subject:`,
    pastPaperSummary,
    ``,
    `Syllabus topics to draw from: ${params.topicNames.length > 0 ? params.topicNames.join(", ") : `Core ${params.examLevelName} ${params.subjectName} syllabus`}.`,
    `Target difficulty: ${params.difficulty}.`,
    ``,
    `Generate EXACTLY:`,
    `- ${params.mcqCount} Section A Multiple Choice Questions (MCQ), each with 4 options (A, B, C, D), 1 or 2 marks, the single correctLabel, and a clear step-by-step explanationMd.`,
    `- ${params.structuredCount} Section B Structured Questions (realistic multi-part Cameroon GCE questions with parts (a), (b), (c) and mark allocations in brackets like [2], [3]), total 6–10 marks each, with a clear markingSchemeMd and worked explanationMd.`,
    ``,
    `Rules:`,
    `- Use clean Markdown and LaTeX math ($...$ for inline, $$...$$ for display) for any equations or formulas.`,
    `- Create original GCE-style questions inspired by the exam style; do NOT claim they are leaked official papers.`,
    `- Return ONLY valid JSON matching this exact schema:`,
    `{`,
    `  "mcqs": [`,
    `    {`,
    `      "statementMd": "string",`,
    `      "marks": 2,`,
    `      "options": [`,
    `        { "label": "A", "contentMd": "string" },`,
    `        { "label": "B", "contentMd": "string" },`,
    `        { "label": "C", "contentMd": "string" },`,
    `        { "label": "D", "contentMd": "string" }`,
    `      ],`,
    `      "correctLabel": "A",`,
    `      "explanationMd": "string"`,
    `    }`,
    `  ],`,
    `  "structured": [`,
    `    {`,
    `      "statementMd": "string (with (a), (b), (c) sub-parts and mark brackets)",`,
    `      "marks": 8,`,
    `      "markingSchemeMd": "string (point-by-point mark breakdown)",`,
    `      "explanationMd": "string (full model solution)"`,
    `    }`,
    `  ]`,
    `}`,
  ].join("\n");

  const parts: Array<
    | { text: string }
    | { inline_data: { mime_type: string; data: string } }
  > = [];

  if (studiedPdfBase64) {
    parts.push({
      inline_data: {
        mime_type: "application/pdf",
        data: studiedPdfBase64,
      },
    });
  }
  parts.push({ text: promptText });

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY!)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    error?: { message?: string };
  };

  if (!response.ok) {
    return {
      ok: false,
      error: data.error?.message ?? "Gemini failed to generate practice exam.",
    };
  }

  const rawText =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? "";

  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned) as GeneratedGcePracticeExam;

    if (
      !Array.isArray(parsed.mcqs) ||
      !Array.isArray(parsed.structured) ||
      (parsed.mcqs.length === 0 && parsed.structured.length === 0)
    ) {
      return {
        ok: false,
        error: "AI returned an incomplete exam structure. Please try again.",
      };
    }

    return {
      ok: true,
      exam: parsed,
      studiedPdfCount: studiedPdfBase64 ? 1 : 0,
    };
  } catch {
    return {
      ok: false,
      error: "Could not parse AI-generated exam JSON. Please try again.",
    };
  }
}

/**
 * Provides clearly labeled provisional AI feedback on a student's structured/essay answer
 * against the marking scheme. Never claims to be an official GCE examiner decision.
 */
export async function generateProvisionalStructuredFeedback(params: {
  questionMd: string;
  markingSchemeMd: string;
  studentAnswer: string;
  maxMarks: number;
}): Promise<string | null> {
  const services = getServiceStatus();
  if (!services.gemini || !params.studentAnswer.trim()) return null;

  const env = getServerEnv();
  const model = env.GEMINI_MODEL || "gemini-2.5-flash";

  const prompt = [
    "You are a Cameroon GCE study coach providing PROVISIONAL feedback on a student's structured exam answer.",
    `Maximum marks: ${params.maxMarks}.`,
    `Question:\n${params.questionMd}`,
    `Marking Scheme:\n${params.markingSchemeMd}`,
    `Student's Answer:\n${params.studentAnswer}`,
    "In 3–5 concise bullet points, state: (1) what the student got right, (2) what key points or working steps were missed, and (3) a provisional estimated mark range out of the maximum marks. Clearly note this is provisional AI study feedback, not an official GCE examiner grade.",
  ].join("\n\n");

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY!)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 350 },
        }),
      },
    );
    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return (
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim() || null
    );
  } catch {
    return null;
  }
}
