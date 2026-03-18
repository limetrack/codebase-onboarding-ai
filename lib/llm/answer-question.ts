import { z } from "zod";
import type { RepoAnalysis } from "@/types/analysis";
import { callOpenAiJson } from "@/lib/llm/openai";
import { compactText } from "@/lib/utils/text";

const answerSchema = z.object({
  answer: z.string().min(1).max(2400)
});

function buildQuestionContext(analysis: RepoAnalysis) {
  return JSON.stringify(
    {
      repo: analysis.repo,
      overview: {
        summary: analysis.overview.summary,
        probablePurpose: analysis.overview.probablePurpose,
        stack: analysis.overview.stack,
        projectType: analysis.overview.projectType,
        packageManager: analysis.overview.packageManager,
        workspaceLayout: analysis.overview.workspaceLayout,
        runtimeTargets: analysis.overview.runtimeTargets,
        dependencyHighlights: analysis.overview.dependencyHighlights,
        scriptHighlights: analysis.overview.scriptHighlights,
        documentationSignals: analysis.overview.documentationSignals,
        coreInsights: analysis.overview.coreInsights
      },
      architecture: {
        summary: analysis.architecture.summary,
        entryPoints: analysis.architecture.entryPoints,
        modules: analysis.architecture.modules,
        runtimeModel: analysis.architecture.runtimeModel,
        conventions: analysis.architecture.conventions,
        configFiles: analysis.architecture.configFiles,
        testingAndQuality: analysis.architecture.testingAndQuality,
        dataAndInfra: analysis.architecture.dataAndInfra
      },
      keyComponents: analysis.keyComponents.slice(0, 10),
      relationships: analysis.relationships.slice(0, 12),
      onboarding: analysis.onboarding,
      raw: {
        importantFiles: analysis.raw?.importantFiles?.slice(0, 18) ?? [],
        fileDigests: analysis.raw?.fileDigests?.slice(0, 14) ?? []
      }
    },
    null,
    2
  );
}

export async function answerRepositoryQuestion(question: string, analysis: RepoAnalysis) {
  return answerRepositoryQuestionWithHistory(question, analysis, []);
}

export async function answerRepositoryQuestionWithHistory(
  question: string,
  analysis: RepoAnalysis,
  history: Array<{ role: "user" | "assistant"; content: string }>
) {
  if (!process.env.OPENAI_API_KEY?.trim()) {
    return null;
  }

  const compactHistory = history.slice(-8);
  const userPrompt = [
    "Answer a developer's onboarding question about this repository.",
    "Use only the provided structured analysis context.",
    "Be concrete, name relevant files/modules/scripts when possible, and acknowledge uncertainty when the context is incomplete.",
    "Return strict JSON only with key answer.",
    "",
    "Conversation history:",
    ...(compactHistory.length
      ? compactHistory.map((message) => `- ${message.role}: ${compactText(message.content, 400)}`)
      : ["- none"]),
    "",
    `Question: ${compactText(question.trim(), 500)}`,
    "",
    "Repository analysis context:",
    buildQuestionContext(analysis)
  ].join("\n");

  return callOpenAiJson(
    answerSchema,
    "You answer repository onboarding questions using structured evidence. Respond with valid JSON only.",
    userPrompt
  );
}
