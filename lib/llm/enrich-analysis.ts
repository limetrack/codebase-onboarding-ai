import { z } from "zod";
import { RepoAnalysisSchema, type RepoAnalysis } from "@/lib/analysis/schema";
import { fetchRepositoryFile, type GitHubRepository, type GitHubTreeEntry } from "@/lib/github/client";
import { callOpenAiJson, callOpenAiText, parseJsonResponse } from "@/lib/llm/openai";
import { compactText, extractFirstParagraph, uniqueStrings } from "@/lib/utils/text";

const MAX_CANDIDATE_PATHS = 72;
const MAX_SELECTED_PATHS = 14;
const MAX_BOOTSTRAP_FILE_CHARS = 1400;
const MAX_PLANNING_FILE_CHARS = 800;
const MAX_SELECTED_FILE_CHARS = 1800;
const MAX_TREE_PREVIEW_PATHS = 44;
const MAX_TOP_LEVEL_SEGMENTS = 10;
const MAX_FILE_DIGESTS = 18;

const investigationPlanSchema = z.object({
  projectSynopsis: z.string().optional(),
  focusAreas: z
    .array(
      z.object({
        name: z.string(),
        rationale: z.string(),
        paths: z.array(z.string()).default([])
      })
    )
    .default([]),
  selectedPaths: z.array(z.string()).default([]),
  openQuestions: z.array(z.string()).default([])
});

export type OpenAiAnalysisContext = {
  owner: string;
  repo: string;
  githubToken?: string | null;
  metadata: GitHubRepository;
  normalizedUrl: string;
  languages: string[];
  tree: GitHubTreeEntry[];
  readme: string | null;
  importantFiles: Record<string, string | null>;
};

type InvestigationPlan = z.infer<typeof investigationPlanSchema>;

function hasIgnoredSegment(path: string) {
  return path.split("/").some((segment) =>
    [
      "node_modules",
      ".git",
      ".next",
      ".turbo",
      "dist",
      "build",
      "coverage",
      "vendor",
      "__snapshots__"
    ].includes(segment)
  );
}

function isTextLikePath(path: string) {
  const lowerPath = path.toLowerCase();
  const fileName = lowerPath.split("/").pop() ?? lowerPath;

  if (hasIgnoredSegment(path)) {
    return false;
  }

  if (
    [
      "package-lock.json",
      "pnpm-lock.yaml",
      "yarn.lock",
      "bun.lock",
      "bun.lockb",
      ".gitignore",
      ".eslintcache"
    ].includes(fileName)
  ) {
    return false;
  }

  if (
    [
      "dockerfile",
      "makefile",
      "procfile",
      "readme.md",
      "contributing.md",
      ".env.example",
      ".env.local.example"
    ].includes(fileName)
  ) {
    return true;
  }

  return /\.(ts|tsx|js|jsx|mjs|cjs|json|md|mdx|yml|yaml|toml|prisma|sql|graphql|gql|env|txt|css|scss|less|html|xml|sh)$/i.test(
    path
  );
}

function scorePath(path: string) {
  let score = 0;
  const lowerPath = path.toLowerCase();
  const fileName = lowerPath.split("/").pop() ?? lowerPath;

  if (!isTextLikePath(path)) {
    return -1000;
  }

  if (["readme.md", "contributing.md"].includes(fileName)) {
    score += 120;
  }

  if (fileName === "package.json") {
    score += lowerPath.includes("/") ? 92 : 110;
  }

  if (
    /(next\.config|vite\.config|tsconfig\.json|turbo\.json|pnpm-workspace\.yaml|tailwind\.config|eslint\.config|docker-compose|compose\.yaml|prisma\/schema\.prisma)/i.test(
      lowerPath
    )
  ) {
    score += 96;
  }

  if (/(^|\/)(app|src\/app)\/.+(page|layout|route)\.(ts|tsx|js|jsx)$/i.test(lowerPath)) {
    score += 94;
  }

  if (/(^|\/)(pages|src\/pages)\/.+\.(ts|tsx|js|jsx)$/i.test(lowerPath)) {
    score += 85;
  }

  if (/(^|\/)(api|src\/api|app\/api|src\/app\/api)\//i.test(lowerPath)) {
    score += 82;
  }

  if (/(^|\/)(server|main|index)\.(ts|tsx|js|jsx)$/i.test(fileName)) {
    score += 84;
  }

  if (/(^|\/)(src\/)?(components|features|lib|services|hooks|store|state|prisma|db|docs|tests?|__tests__)\//i.test(lowerPath)) {
    score += 52;
  }

  if (/^apps\/[^/]+\//i.test(lowerPath) || /^packages\/[^/]+\//i.test(lowerPath)) {
    score += 46;
  }

  if (/\.test\.|\.spec\./i.test(lowerPath)) {
    score += 26;
  }

  score += Math.max(0, 22 - lowerPath.split("/").length * 2);

  return score;
}

function normalizeFileContent(content: string | null | undefined, maxLength: number) {
  if (!content) {
    return null;
  }

  const trimmed = content.replace(/\r/g, "").replace(/\n{4,}/g, "\n\n\n").trim();
  if (!trimmed) {
    return null;
  }

  return compactText(trimmed, maxLength);
}

function selectCandidatePaths(tree: GitHubTreeEntry[], alreadyFetched: string[]) {
  const fetchedSet = new Set(alreadyFetched);

  return tree
    .filter((entry) => entry.type === "blob")
    .map((entry) => entry.path)
    .filter((path) => !fetchedSet.has(path))
    .filter(isTextLikePath)
    .sort((left, right) => scorePath(right) - scorePath(left) || left.localeCompare(right))
    .slice(0, MAX_CANDIDATE_PATHS);
}

function buildTreeSummary(tree: GitHubTreeEntry[]) {
  const fileEntries = tree.filter((entry) => entry.type === "blob");
  const topLevelCounts = new Map<string, number>();

  for (const entry of fileEntries) {
    const [segment] = entry.path.split("/");
    const label = segment ?? "(root)";
    topLevelCounts.set(label, (topLevelCounts.get(label) ?? 0) + 1);
  }

  const topLevel = [...topLevelCounts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, MAX_TOP_LEVEL_SEGMENTS)
    .map(([segment, count]) => `${segment} (${count})`);

  const representativePaths = fileEntries
    .map((entry) => entry.path)
    .filter(isTextLikePath)
    .sort((left, right) => scorePath(right) - scorePath(left) || left.localeCompare(right))
    .slice(0, MAX_TREE_PREVIEW_PATHS);

  return [
    `Total files: ${fileEntries.length}`,
    `Top-level areas: ${topLevel.join(", ") || "n/a"}`,
    "Representative files:",
    ...representativePaths.map((path) => `- ${path}`)
  ].join("\n");
}

function buildFileSections(files: Record<string, string | null>, maxLength: number) {
  return Object.entries(files)
    .filter(([, content]) => Boolean(content?.trim()))
    .map(([path, content]) => `FILE: ${path}\n${normalizeFileContent(content, maxLength)}`)
    .join("\n\n");
}

function buildSchemaSkeleton() {
  return JSON.stringify(
    {
      repo: {
        name: "string",
        owner: "string",
        url: "https://github.com/owner/repo",
        description: "string",
        stars: 0,
        forks: 0,
        primaryLanguage: "string",
        languages: ["string"]
      },
      overview: {
        summary: "string",
        probablePurpose: "string",
        stack: ["string"],
        projectType: "string",
        packageManager: "string",
        workspaceLayout: "string",
        runtimeTargets: ["string"],
        dependencyHighlights: ["string"],
        scriptHighlights: ["string"],
        documentationSignals: ["string"],
        coreInsights: ["string"]
      },
      architecture: {
        summary: "string",
        entryPoints: ["string"],
        modules: [
          {
            name: "string",
            description: "string",
            paths: ["string"],
            evidence: ["string"],
            fileCount: 0
          }
        ],
        runtimeModel: ["string"],
        conventions: ["string"],
        configFiles: ["string"],
        testingAndQuality: ["string"],
        dataAndInfra: ["string"]
      },
      keyComponents: [
        {
          name: "string",
          path: "string",
          role: "string",
          whyItMatters: "string",
          signals: ["string"]
        }
      ],
      relationships: [
        {
          source: "string",
          target: "string",
          label: "string"
        }
      ],
      onboarding: {
        quickStart: ["string"],
        readingOrder: ["string"],
        firstThingsToInspect: ["string"],
        setupNotes: ["string"],
        prerequisites: ["string"],
        verificationSteps: ["string"],
        commonPitfalls: ["string"]
      },
      raw: {
        readme: "string",
        importantFiles: ["string"],
        fileDigests: [
          {
            path: "string",
            summary: "string"
          }
        ]
      }
    },
    null,
    2
  );
}

function buildPlanningPrompt(context: OpenAiAnalysisContext, candidatePaths: string[]) {
  return [
    "Plan a deep repository analysis for developer onboarding.",
    "Select the additional files that need to be inspected to understand architecture, setup, runtime behavior, data flow, and important modules.",
    `Return strict JSON only with keys projectSynopsis, focusAreas, selectedPaths, openQuestions.`,
    `selectedPaths must contain at most ${MAX_SELECTED_PATHS} paths and every path must come from the provided candidate list.`,
    "",
    `Repository: ${context.metadata.full_name}`,
    `Description: ${context.metadata.description ?? "n/a"}`,
    `Languages: ${context.languages.join(", ") || "unknown"}`,
    `README first paragraph: ${compactText(extractFirstParagraph(context.readme ?? ""), 500) || "n/a"}`,
    "",
    "Repository tree summary:",
    buildTreeSummary(context.tree),
    "",
    "Bootstrap files already inspected:",
    buildFileSections(context.importantFiles, MAX_PLANNING_FILE_CHARS) || "No bootstrap files were available.",
    "",
    "Candidate files you may choose from:",
    ...candidatePaths.map((path) => `- ${path}`)
  ].join("\n");
}

async function createInvestigationPlan(context: OpenAiAnalysisContext) {
  const bootstrapPaths = Object.keys(context.importantFiles);
  const candidatePaths = selectCandidatePaths(context.tree, bootstrapPaths);

  if (!candidatePaths.length) {
    return {
      projectSynopsis: undefined,
      focusAreas: [],
      selectedPaths: [],
      openQuestions: []
    } satisfies InvestigationPlan;
  }

  const plan = await callOpenAiJson(
    investigationPlanSchema,
    "You are a staff engineer deciding which repository files must be inspected before producing a detailed onboarding analysis. Respond with valid JSON only.",
    buildPlanningPrompt(context, candidatePaths)
  );

  if (!plan) {
    return {
      projectSynopsis: undefined,
      focusAreas: [],
      selectedPaths: candidatePaths.slice(0, Math.min(MAX_SELECTED_PATHS, 10)),
      openQuestions: []
    } satisfies InvestigationPlan;
  }

  const availablePaths = new Set(candidatePaths);
  const selectedPaths = uniqueStrings(plan.selectedPaths)
    .map((path) => path.replace(/^\/+/, "").trim())
    .filter((path) => availablePaths.has(path))
    .slice(0, MAX_SELECTED_PATHS);

  return {
    ...plan,
    focusAreas: plan.focusAreas.slice(0, 8),
    selectedPaths
  };
}

async function fetchSelectedFiles(context: OpenAiAnalysisContext, selectedPaths: string[]) {
  const filePairs = await Promise.all(
    selectedPaths.map(async (path) => [path, await fetchRepositoryFile(context.owner, context.repo, path, context.githubToken)] as const)
  );

  return Object.fromEntries(filePairs);
}

function buildFinalPrompt(
  context: OpenAiAnalysisContext,
  plan: InvestigationPlan,
  selectedFiles: Record<string, string | null>
) {
  return [
    "Produce a detailed repository onboarding analysis for a developer who needs to understand this codebase in depth.",
    "Use only the repository evidence provided here. When something is uncertain, state it as likely or probable instead of presenting it as fact.",
    "Return strict JSON only. Do not wrap JSON in markdown.",
    "Populate every required field. Keep arrays meaningful rather than exhaustive noise.",
    "For architecture.modules, describe the real responsibility of each module, not generic labels.",
    "For onboarding, give a practical reading sequence, setup notes, verification steps, and common pitfalls.",
    "",
    "Target JSON shape:",
    buildSchemaSkeleton(),
    "",
    `Repository: ${context.metadata.full_name}`,
    `Canonical URL: ${context.normalizedUrl}`,
    `Description: ${context.metadata.description ?? "n/a"}`,
    `Languages: ${context.languages.join(", ") || "unknown"}`,
    `README excerpt: ${compactText(context.readme ?? "", 2800) || "n/a"}`,
    "",
    `Planner synopsis: ${plan.projectSynopsis ?? "n/a"}`,
    "Focus areas:",
    ...(plan.focusAreas.length
      ? plan.focusAreas.map((area) => `- ${area.name}: ${area.rationale}${area.paths.length ? ` [${area.paths.join(", ")}]` : ""}`)
      : ["- none"]),
    "Open questions to resolve:",
    ...(plan.openQuestions.length ? plan.openQuestions.map((item) => `- ${item}`) : ["- none"]),
    "",
    "Repository tree summary:",
    buildTreeSummary(context.tree),
    "",
    "Bootstrap evidence:",
    buildFileSections(context.importantFiles, MAX_BOOTSTRAP_FILE_CHARS) || "No bootstrap evidence available.",
    "",
    "Additional inspected files:",
    buildFileSections(selectedFiles, MAX_SELECTED_FILE_CHARS) || "No additional files were inspected."
  ].join("\n");
}

async function repairAnalysisResponse(rawResponse: string, context: OpenAiAnalysisContext, inspectedPaths: string[]) {
  const repairPrompt = [
    "Repair the following repository analysis so that it matches the required JSON schema exactly.",
    "Return strict JSON only. Preserve meaning where possible, but fill missing fields with evidence-based content from the response.",
    "",
    "Required JSON shape:",
    buildSchemaSkeleton(),
    "",
    `Repository identity must be ${context.metadata.owner.login}/${context.metadata.name}.`,
    `Known inspected files: ${inspectedPaths.join(", ") || "none"}`,
    "",
    "Invalid analysis to repair:",
    rawResponse
  ].join("\n");

  return callOpenAiJson(
    RepoAnalysisSchema,
    "You repair repository analysis JSON into a valid schema. Respond with valid JSON only.",
    repairPrompt
  );
}

function countFilesForPaths(paths: string[], tree: GitHubTreeEntry[]) {
  const fileEntries = tree.filter((entry) => entry.type === "blob").map((entry) => entry.path);
  return fileEntries.filter((filePath) => paths.some((path) => filePath === path || filePath.startsWith(`${path}/`))).length || undefined;
}

function normalizeStringList(values: string[] | undefined, limit?: number) {
  const normalized = uniqueStrings(values ?? []).map((value) => compactText(value, 240));
  return typeof limit === "number" ? normalized.slice(0, limit) : normalized;
}

function normalizeAnalysis(context: OpenAiAnalysisContext, analysis: RepoAnalysis, inspectedFiles: Record<string, string | null>) {
  const inspectedPaths = uniqueStrings([
    ...Object.keys(context.importantFiles),
    ...Object.keys(inspectedFiles),
    ...(analysis.raw?.importantFiles ?? [])
  ]);

  const fileDigests = [
    ...(analysis.raw?.fileDigests ?? []).filter((digest) => inspectedPaths.includes(digest.path)),
    ...inspectedPaths
      .filter((path) => !(analysis.raw?.fileDigests ?? []).some((digest) => digest.path === path))
      .slice(0, MAX_FILE_DIGESTS)
      .map((path) => ({
        path,
        summary: `Inspected as part of the OpenAI analysis context for architecture, setup, or runtime behavior.`
      }))
  ].slice(0, MAX_FILE_DIGESTS);

  return RepoAnalysisSchema.parse({
    ...analysis,
    repo: {
      name: context.metadata.name,
      owner: context.metadata.owner.login,
      url: context.normalizedUrl,
      description: context.metadata.description ?? analysis.repo.description,
      stars: context.metadata.stargazers_count,
      forks: context.metadata.forks_count,
      primaryLanguage: context.metadata.language ?? analysis.repo.primaryLanguage,
      languages: context.languages.length ? context.languages : analysis.repo.languages
    },
    overview: {
      ...analysis.overview,
      stack: normalizeStringList(analysis.overview.stack, 14),
      runtimeTargets: normalizeStringList(analysis.overview.runtimeTargets, 10),
      dependencyHighlights: normalizeStringList(analysis.overview.dependencyHighlights, 12),
      scriptHighlights: normalizeStringList(analysis.overview.scriptHighlights, 12),
      documentationSignals: normalizeStringList(analysis.overview.documentationSignals, 10),
      coreInsights: normalizeStringList(analysis.overview.coreInsights, 10)
    },
    architecture: {
      ...analysis.architecture,
      entryPoints: normalizeStringList(analysis.architecture.entryPoints, 10),
      modules: analysis.architecture.modules.slice(0, 10).map((module) => ({
        ...module,
        paths: normalizeStringList(module.paths, 6),
        evidence: normalizeStringList(module.evidence, 6),
        fileCount: module.fileCount ?? countFilesForPaths(module.paths, context.tree)
      })),
      runtimeModel: normalizeStringList(analysis.architecture.runtimeModel, 10),
      conventions: normalizeStringList(analysis.architecture.conventions, 12),
      configFiles: normalizeStringList(analysis.architecture.configFiles, 12),
      testingAndQuality: normalizeStringList(analysis.architecture.testingAndQuality, 10),
      dataAndInfra: normalizeStringList(analysis.architecture.dataAndInfra, 10)
    },
    keyComponents: analysis.keyComponents.slice(0, 14).map((component) => ({
      ...component,
      signals: normalizeStringList(component.signals, 6)
    })),
    relationships: analysis.relationships
      .map((relationship) => ({
        source: compactText(relationship.source, 120),
        target: compactText(relationship.target, 120),
        label: relationship.label ? compactText(relationship.label, 120) : undefined
      }))
      .filter(
        (relationship, index, items) =>
          relationship.source &&
          relationship.target &&
          index ===
            items.findIndex(
              (candidate) =>
                candidate.source === relationship.source &&
                candidate.target === relationship.target &&
                candidate.label === relationship.label
            )
      )
      .slice(0, 18),
    onboarding: {
      quickStart: normalizeStringList(analysis.onboarding.quickStart, 10),
      readingOrder: normalizeStringList(analysis.onboarding.readingOrder, 12),
      firstThingsToInspect: normalizeStringList(analysis.onboarding.firstThingsToInspect, 10),
      setupNotes: normalizeStringList(analysis.onboarding.setupNotes, 10),
      prerequisites: normalizeStringList(analysis.onboarding.prerequisites, 10),
      verificationSteps: normalizeStringList(analysis.onboarding.verificationSteps, 10),
      commonPitfalls: normalizeStringList(analysis.onboarding.commonPitfalls, 10)
    },
    raw: {
      readme: context.readme ?? analysis.raw?.readme,
      importantFiles: inspectedPaths,
      fileDigests
    }
  });
}

export async function analyzeRepositoryWithLlm(context: OpenAiAnalysisContext) {
  if (!process.env.OPENAI_API_KEY?.trim()) {
    return null;
  }

  const plan = await createInvestigationPlan(context);
  const selectedFiles = await fetchSelectedFiles(context, plan.selectedPaths);
  const finalPrompt = buildFinalPrompt(context, plan, selectedFiles);
  const rawResponse = await callOpenAiText(
    "You are a senior full-stack engineer producing a deep, evidence-based onboarding analysis for a GitHub repository. Respond with valid JSON only.",
    finalPrompt
  );

  if (!rawResponse) {
    return null;
  }

  const parsed = parseJsonResponse(RepoAnalysisSchema, rawResponse);

  if (parsed) {
    return normalizeAnalysis(context, parsed, selectedFiles);
  }

  const repaired = await repairAnalysisResponse(rawResponse, context, [
    ...Object.keys(context.importantFiles),
    ...Object.keys(selectedFiles)
  ]);

  if (!repaired) {
    return null;
  }

  return normalizeAnalysis(context, repaired, selectedFiles);
}
