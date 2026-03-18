"use client";

import { useEffect, useMemo, useState } from "react";
import SendRounded from "@mui/icons-material/SendRounded";
import SmartToyRounded from "@mui/icons-material/SmartToyRounded";
import { Button, Chip, Stack, TextField, Typography } from "@mui/material";
import { answerQuestionHeuristically } from "@/lib/analysis/question-answering";
import { AskRepoQuestionResponseSchema } from "@/lib/analysis/schema";
import type { RepoAnalysis } from "@/types/analysis";
import type { NewPinnedInsight } from "@/types/pinned-insight";
import { AnalysisSectionCard } from "@/components/analysis/analysis-section-card";
import { PinInsightButton } from "@/components/analysis/pin-insight-button";
import { SurfaceCard } from "@/components/shared/surface-card";

const promptSuggestions = [
  "Where should I start reading?",
  "How do I run this project?",
  "What are the main modules?"
];

type ThreadMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "llm" | "heuristic";
  pending?: boolean;
};

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function QuestionsPanel({
  analysis,
  onPinInsight
}: {
  analysis: RepoAnalysis;
  onPinInsight?: (insight: NewPinnedInsight) => void;
}) {
  const initialQuestion = promptSuggestions[0];
  const initialAnswer = useMemo(() => answerQuestionHeuristically(initialQuestion, analysis), [analysis, initialQuestion]);
  const initialThread = useMemo<ThreadMessage[]>(
    () => [
      {
        id: createId(),
        role: "user",
        content: initialQuestion
      },
      {
        id: createId(),
        role: "assistant",
        content: initialAnswer,
        mode: "heuristic"
      }
    ],
    [initialAnswer, initialQuestion]
  );
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ThreadMessage[]>(initialThread);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setMessages(initialThread);
    setQuestion("");
    setIsLoading(false);
  }, [initialThread]);

  const lastUserQuestion = [...messages].reverse().find((message) => message.role === "user")?.content;

  async function askQuestion(nextQuestion: string) {
    const trimmedQuestion = nextQuestion.trim();

    if (!trimmedQuestion || isLoading) {
      return;
    }

    const userMessage: ThreadMessage = {
      id: createId(),
      role: "user",
      content: trimmedQuestion
    };
    const placeholderMessage: ThreadMessage = {
      id: createId(),
      role: "assistant",
      content: "Thinking through the repository evidence...",
      pending: true
    };

    const history = messages.filter((message) => !message.pending).map(({ role, content }) => ({ role, content }));

    setMessages((currentMessages) => [...currentMessages, userMessage, placeholderMessage]);
    setIsLoading(true);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: trimmedQuestion,
          analysis,
          history
        })
      });

      if (!response.ok) {
        throw new Error("Question request failed.");
      }

      const payload = AskRepoQuestionResponseSchema.parse(await response.json());

      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          message.id === placeholderMessage.id
            ? {
                id: message.id,
                role: "assistant",
                content: payload.data.answer,
                mode: payload.data.mode
              }
            : message
        )
      );
    } catch {
      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          message.id === placeholderMessage.id
            ? {
                id: message.id,
                role: "assistant",
                content: answerQuestionHeuristically(trimmedQuestion, analysis),
                mode: "heuristic"
              }
            : message
        )
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AnalysisSectionCard
      title="Questions Panel"
      description="A repository-aware chat layer for follow-up onboarding questions based on the generated analysis."
      explainWhy={{
        summary:
          "The chat answers from the structured repository analysis and current thread history. When OpenAI is available it uses the richer analysis context; otherwise it falls back to deterministic answering over the same analysis object.",
        bullets: [
          "OpenAI answers are grounded in the generated repo analysis rather than raw free-form guessing.",
          "Fallback answers still use onboarding, architecture, stack, config, and key-component sections.",
          "Thread history is included so follow-up questions can build on previous answers."
        ]
      }}
    >
      <Stack spacing={2.5}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {promptSuggestions.map((prompt) => (
            <Chip
              key={prompt}
              label={prompt}
              onClick={() => void askQuestion(prompt)}
              variant={lastUserQuestion === prompt ? "filled" : "outlined"}
              color={lastUserQuestion === prompt ? "primary" : "default"}
              disabled={isLoading}
            />
          ))}
        </Stack>

        <Stack
          component="form"
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          onSubmit={(event) => {
            event.preventDefault();

            if (!question.trim()) {
              return;
            }

            void askQuestion(question.trim());
            setQuestion("");
          }}
        >
          <TextField
            fullWidth
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            disabled={isLoading}
            placeholder="Ask about setup, architecture, tests, config, or a specific module/file"
          />
          <Button type="submit" variant="contained" endIcon={<SendRounded />} disabled={isLoading || !question.trim()}>
            {isLoading ? "Thinking..." : "Ask"}
          </Button>
        </Stack>

        <SurfaceCard variant="outlined" sx={{ p: 2.5 }}>
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1} alignItems="center">
              <SmartToyRounded color="primary" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Repository chat
              </Typography>
            </Stack>

            <Stack spacing={1.25} sx={{ maxHeight: 420, overflowY: "auto", pr: 0.5 }}>
              {messages.map((message) => (
                <Stack key={message.id} spacing={0.55} alignItems={message.role === "user" ? "flex-end" : "flex-start"}>
                  <Chip
                    size="small"
                    label={message.role === "user" ? "You" : message.mode === "llm" ? "OpenAI" : "Fallback"}
                    color={message.role === "user" ? "default" : message.mode === "llm" ? "primary" : "default"}
                    variant={message.mode === "llm" ? "filled" : "outlined"}
                  />
                  <SurfaceCard
                    variant="outlined"
                    sx={{
                      p: 1.75,
                      maxWidth: "min(100%, 840px)",
                      borderColor: message.role === "user" ? "rgba(15, 118, 110, 0.24)" : undefined,
                      backgroundColor: message.role === "user" ? "rgba(15, 118, 110, 0.04)" : undefined
                    }}
                  >
                    <Typography
                      color={message.pending ? "text.secondary" : "text.primary"}
                      sx={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}
                    >
                      {message.content}
                    </Typography>
                    {message.role === "assistant" && !message.pending ? (
                      <Stack direction="row" justifyContent="flex-end">
                        <PinInsightButton
                          insight={{
                            section: "Repository chat",
                            title: "Saved answer",
                            detail: message.content
                          }}
                          onPin={onPinInsight}
                        />
                      </Stack>
                    ) : null}
                  </SurfaceCard>
                </Stack>
              ))}
            </Stack>
          </Stack>
        </SurfaceCard>
      </Stack>
    </AnalysisSectionCard>
  );
}
