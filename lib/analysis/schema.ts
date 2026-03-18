import { z } from "zod";

export const AnalyzeRepoRequestSchema = z.object({
  repo: z.string().trim().min(1),
  githubToken: z.string().trim().min(1).max(255).optional()
});

export const AskRepoQuestionRequestSchema = z.object({
  question: z.string().trim().min(2).max(500),
  analysis: z.lazy(() => RepoAnalysisSchema),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(2000)
      })
    )
    .max(12)
    .default([])
});

export const RepositorySummarySchema = z.object({
  name: z.string(),
  owner: z.string(),
  url: z.string().url(),
  description: z.string().optional(),
  stars: z.number().optional(),
  forks: z.number().optional(),
  primaryLanguage: z.string().optional(),
  languages: z.array(z.string()).default([])
});

export const OverviewSchema = z.object({
  summary: z.string(),
  probablePurpose: z.string(),
  stack: z.array(z.string()).default([]),
  projectType: z.string().optional(),
  packageManager: z.string().optional(),
  workspaceLayout: z.string().optional(),
  runtimeTargets: z.array(z.string()).default([]),
  dependencyHighlights: z.array(z.string()).default([]),
  scriptHighlights: z.array(z.string()).default([]),
  documentationSignals: z.array(z.string()).default([]),
  coreInsights: z.array(z.string()).default([])
});

export const ArchitectureModuleSchema = z.object({
  name: z.string(),
  description: z.string(),
  paths: z.array(z.string()).default([]),
  evidence: z.array(z.string()).default([]),
  fileCount: z.number().optional()
});

export const ArchitectureSchema = z.object({
  summary: z.string(),
  entryPoints: z.array(z.string()).default([]),
  modules: z.array(ArchitectureModuleSchema).default([]),
  runtimeModel: z.array(z.string()).default([]),
  conventions: z.array(z.string()).default([]),
  configFiles: z.array(z.string()).default([]),
  testingAndQuality: z.array(z.string()).default([]),
  dataAndInfra: z.array(z.string()).default([])
});

export const KeyComponentSchema = z.object({
  name: z.string(),
  path: z.string(),
  role: z.string(),
  whyItMatters: z.string().optional(),
  signals: z.array(z.string()).default([])
});

export const RelationshipSchema = z.object({
  source: z.string(),
  target: z.string(),
  label: z.string().optional()
});

export const OnboardingSchema = z.object({
  quickStart: z.array(z.string()).default([]),
  readingOrder: z.array(z.string()).default([]),
  firstThingsToInspect: z.array(z.string()).default([]),
  setupNotes: z.array(z.string()).default([]),
  prerequisites: z.array(z.string()).default([]),
  verificationSteps: z.array(z.string()).default([]),
  commonPitfalls: z.array(z.string()).default([])
});

export const RepoAnalysisSchema = z.object({
  repo: RepositorySummarySchema,
  overview: OverviewSchema,
  architecture: ArchitectureSchema,
  keyComponents: z.array(KeyComponentSchema).default([]),
  relationships: z.array(RelationshipSchema).default([]),
  onboarding: OnboardingSchema,
  raw: z
    .object({
      readme: z.string().optional(),
      importantFiles: z.array(z.string()).default([]),
      fileDigests: z
        .array(
          z.object({
            path: z.string(),
            summary: z.string()
          })
        )
        .default([])
    })
    .optional()
});

export const AnalyzeRepoResponseSchema = z.object({
  data: RepoAnalysisSchema
});

export const AskRepoQuestionResponseSchema = z.object({
  data: z.object({
    answer: z.string(),
    mode: z.enum(["llm", "heuristic"])
  })
});

export type AnalyzeRepoRequest = z.infer<typeof AnalyzeRepoRequestSchema>;
export type AskRepoQuestionRequest = z.infer<typeof AskRepoQuestionRequestSchema>;
export type RepoAnalysis = z.infer<typeof RepoAnalysisSchema>;
export type ArchitectureModule = z.infer<typeof ArchitectureModuleSchema>;
