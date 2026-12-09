import { getServerEnv, getServiceStatus } from "@/lib/env";

export interface TutorMessageInput {
  role: "user" | "assistant";
  content: string;
}

export interface TutorReplyResult {
  ok: true;
  reply: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

export interface TutorReplyError {
  ok: false;
  error: string;
}

export async function generateGeminiTutorReply(params: {
  examLevel: string;
  subjectName: string;
  history: TutorMessageInput[];
}): Promise<TutorReplyResult | TutorReplyError> {
  const services = getServiceStatus();
  if (!services.gemini) {
    return {
      ok: false,
      error:
        "Gemini AI is not configured yet. Add GEMINI_API_KEY to .env to enable live AI tutoring.",
    };
  }

  const env = getServerEnv();
  const model = env.GEMINI_MODEL || "gemini-2.5-flash";

  const systemInstruction = [
    "You are GCE Success AI Tutor, a patient, rigorous personal academic tutor for students in Cameroon preparing for GCE Ordinary Level (O Level) and Advanced Level (A Level) examinations.",
    `Student context: Examination Level = ${params.examLevel}; Current Subject = ${params.subjectName}.`,
    "Rules:",
    "1. Prioritize teaching step-by-step understanding rather than just giving bare answers.",
    "2. Adapt depth and terminology to the student's GCE level.",
    "3. Never fabricate official Cameroon GCE Board past questions or claim AI-generated exercises are official board papers.",
    "4. Keep formatting clean with numbered steps and clear equations.",
  ].join("\n");

  const contents = params.history.slice(-12).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY!)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1200,
        },
      }),
    },
  );

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    error?: { message?: string };
  };

  if (!response.ok) {
    return {
      ok: false,
      error: data.error?.message ?? "Gemini API request failed. Please try again.",
    };
  }

  const replyText =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? "";

  if (!replyText) {
    return {
      ok: false,
      error: "The AI tutor returned an empty response. Please rephrase your question.",
    };
  }

  return {
    ok: true,
    reply: replyText,
    model,
    inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
  };
}
