import { NextRequest, NextResponse } from "next/server";
import {
  AskRepoQuestionRequestSchema,
  AskRepoQuestionResponseSchema
} from "@/lib/analysis/schema";
import { answerQuestionHeuristically } from "@/lib/analysis/question-answering";
import { answerRepositoryQuestionWithHistory } from "@/lib/llm/answer-question";
import { ZodError } from "zod";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const payload = AskRepoQuestionRequestSchema.parse(await request.json());
    const llmAnswer = await answerRepositoryQuestionWithHistory(payload.question, payload.analysis, payload.history);

    return NextResponse.json(
      AskRepoQuestionResponseSchema.parse({
        data: {
          answer: llmAnswer?.answer ?? answerQuestionHeuristically(payload.question, payload.analysis),
          mode: llmAnswer ? "llm" : "heuristic"
        }
      })
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Enter a valid repository question.",
          code: "INVALID_QUESTION_REQUEST"
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "The repository question could not be answered right now.",
        code: "QUESTION_ANSWER_FAILED"
      },
      { status: 500 }
    );
  }
}
