import { buildHeuristicAnalysis } from "@/lib/analysis/heuristics";
import { type RepoAnalysis, RepoAnalysisSchema } from "@/lib/analysis/schema";
import {
  fetchRepository,
  fetchRepositoryFile,
  fetchRepositoryLanguages,
  fetchRepositoryReadme,
  fetchRepositoryTree,
  GitHubApiError
} from "@/lib/github/client";
import { InvalidGitHubUrlError, parseGitHubRepoUrl, repoUrlSchema } from "@/lib/github/parser";
import { analyzeRepositoryWithLlm } from "@/lib/llm/enrich-analysis";
import { ZodError } from "zod";

const importantFilePriority = [
  "package.json",
  "pnpm-workspace.yaml",
  "turbo.json",
  "next.config.ts",
  "next.config.js",
  "next.config.mjs",
  "vite.config.ts",
  "vite.config.js",
  "tsconfig.json",
  "tailwind.config.ts",
  "tailwind.config.js",
  "eslint.config.js",
  "eslint.config.mjs",
  "Dockerfile",
  "pyproject.toml",
  "Cargo.toml",
  "pom.xml",
  "requirements.txt",
  ".env.example",
  "docker-compose.yml",
  "compose.yaml",
  "README.md",
  "CONTRIBUTING.md",
  "docs/README.md",
  "docs/architecture.md",
  "docs/ARCHITECTURE.md",
  "prisma/schema.prisma",
  "src/app/layout.tsx",
  "src/app/page.tsx",
  "app/layout.tsx",
  "app/page.tsx",
  "src/pages/_app.tsx",
  "pages/_app.tsx",
  "src/pages/index.tsx",
  "pages/index.tsx",
  "src/main.tsx",
  "src/main.ts",
  "src/index.tsx",
  "src/index.ts",
  "server.ts",
  "server.js",
  "main.ts",
  "main.js",
  "index.ts",
  "index.js"
];

function firstMatching(paths: string[], pattern: RegExp, limit: number) {
  return paths.filter((path) => pattern.test(path)).slice(0, limit);
}

function selectImportantFiles(paths: string[]) {
  const selected = importantFilePriority.filter((path) => paths.includes(path));
  const workspaceManifests = paths
    .filter((path) => /^apps\/[^/]+\/package\.json$/.test(path) || /^packages\/[^/]+\/package\.json$/.test(path))
    .slice(0, 6);
  const apiRoutes = [
    ...firstMatching(paths, /^src\/app\/api\/.+\/route\.(ts|tsx|js|jsx)$/i, 2),
    ...firstMatching(paths, /^app\/api\/.+\/route\.(ts|tsx|js|jsx)$/i, 2),
    ...firstMatching(paths, /^src\/pages\/api\/.+\.(ts|tsx|js|jsx)$/i, 2),
    ...firstMatching(paths, /^pages\/api\/.+\.(ts|tsx|js|jsx)$/i, 2)
  ];
  const docs = [
    ...firstMatching(paths, /^(docs|documentation)\/[^/]+\.md$/i, 2),
    ...firstMatching(paths, /(^|\/)(contributing|CONTRIBUTING)\.md$/i, 1),
    ...firstMatching(paths, /(^|\/)(architecture|ARCHITECTURE)\.md$/i, 1)
  ];
  const appConfigs = [
    ...firstMatching(paths, /^apps\/[^/]+\/package\.json$/i, 4),
    ...firstMatching(paths, /^apps\/[^/]+\/next\.config\.(ts|js|mjs)$/i, 2),
    ...firstMatching(paths, /^apps\/[^/]+\/tsconfig\.json$/i, 2)
  ];
  const packageConfigs = [...firstMatching(paths, /^packages\/[^/]+\/package\.json$/i, 4)];
  const tests = [
    ...firstMatching(paths, /^(test|tests|__tests__)\/[^/]+\.(ts|tsx|js|jsx)$/i, 2),
    ...firstMatching(paths, /^src\/.*(__tests__|tests)\/[^/]+\.(ts|tsx|js|jsx)$/i, 2)
  ];

  return [...new Set([...selected, ...workspaceManifests, ...appConfigs, ...packageConfigs, ...apiRoutes, ...docs, ...tests])].slice(
    0,
    32
  );
}

export async function analyzeRepository(repoUrl: string): Promise<RepoAnalysis> {
  return analyzeRepositoryWithAccess(repoUrl, {});
}

export async function analyzeRepositoryWithAccess(
  repoUrl: string,
  options: {
    githubToken?: string | null;
  }
): Promise<RepoAnalysis> {
  const validatedUrl = repoUrlSchema.parse(repoUrl);
  const { owner, repo, normalizedUrl } = parseGitHubRepoUrl(validatedUrl);
  const githubToken = options.githubToken?.trim() || null;

  const metadata = await fetchRepository(owner, repo, githubToken);
  const [languageMap, tree, readme] = await Promise.all([
    fetchRepositoryLanguages(owner, repo, githubToken),
    fetchRepositoryTree(owner, repo, metadata.default_branch, githubToken),
    fetchRepositoryReadme(owner, repo, githubToken)
  ]);

  const importantFilePaths = selectImportantFiles(tree.map((entry) => entry.path));
  const importantFilePairs = await Promise.all(
    importantFilePaths.map(async (path) => [path, await fetchRepositoryFile(owner, repo, path, githubToken)] as const)
  );
  const importantFiles = Object.fromEntries(importantFilePairs);
  const analysisContext = {
    metadata,
    normalizedUrl,
    languages: Object.keys(languageMap).slice(0, 6),
    tree,
    readme,
    importantFiles
  } as const;

  const llmAnalysis = await analyzeRepositoryWithLlm({
    owner,
    repo,
    githubToken,
    ...analysisContext
  });

  if (llmAnalysis) {
    return RepoAnalysisSchema.parse(llmAnalysis);
  }

  const heuristicAnalysis = buildHeuristicAnalysis(analysisContext);
  return RepoAnalysisSchema.parse(heuristicAnalysis);
}

export function mapAnalysisError(error: unknown) {
  if (error instanceof ZodError) {
    return {
      status: 400,
      body: { error: "Enter a valid GitHub repository URL.", code: "INVALID_ANALYZE_REQUEST" }
    };
  }

  if (error instanceof InvalidGitHubUrlError) {
    return {
      status: 400,
      body: { error: error.message, code: "INVALID_REPO_URL" }
    };
  }

  if (error instanceof GitHubApiError) {
    return {
      status: error.status,
      body: { error: error.message, code: error.code }
    };
  }

  return {
    status: 500,
    body: {
      error: "The repository could not be analyzed right now.",
      code: "ANALYSIS_FAILED"
    }
  };
}
