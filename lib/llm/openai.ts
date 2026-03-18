import { z } from "zod";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_OPENAI_MODEL = "gpt-5.4";
const OPENAI_TIMEOUT_MS = 45000;

function cleanJsonBlock(content: string) {
  return content.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "").trim();
}

export function parseJsonResponse<T>(schema: z.ZodType<T>, payload: string) {
  try {
    const parsed = schema.safeParse(JSON.parse(cleanJsonBlock(payload)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function callOpenAiText(systemPrompt: string, userPrompt: string) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    return null;
  }

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL,
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userPrompt
        }
      ]
    }),
    signal: AbortSignal.timeout(OPENAI_TIMEOUT_MS)
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string;
      };
    }>;
  };

  return payload.choices?.[0]?.message?.content?.trim() ?? null;
}

export async function callOpenAiJson<T>(schema: z.ZodType<T>, systemPrompt: string, userPrompt: string) {
  const raw = await callOpenAiText(systemPrompt, userPrompt);

  if (!raw) {
    return null;
  }

  return parseJsonResponse(schema, raw);
}
