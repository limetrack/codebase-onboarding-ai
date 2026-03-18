import type { GitHubRepository, GitHubTreeEntry } from "@/lib/github/client";
import {
  type ArchitectureModule,
  RepoAnalysisSchema,
  type RepoAnalysis
} from "@/lib/analysis/schema";
import { compactText, extractFirstParagraph, humanizeSegment, uniqueStrings } from "@/lib/utils/text";

type PackageManifest = {
  name?: string;
  private?: boolean;
  packageManager?: string;
  bin?: string | Record<string, string>;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  workspaces?: string[] | { packages?: string[] };
  engines?: Record<string, string>;
};

type DependencyReason = {
  label: string;
  reason: string;
};

export type HeuristicContext = {
  metadata: GitHubRepository;
  normalizedUrl: string;
  languages: string[];
  tree: GitHubTreeEntry[];
  readme: string | null;
  importantFiles: Record<string, string | null>;
};

const frameworkMatchers = [
  { keyword: "next", label: "Next.js" },
  { keyword: "react", label: "React" },
  { keyword: "typescript", label: "TypeScript" },
  { keyword: "express", label: "Express" },
  { keyword: "@nestjs/core", label: "NestJS" },
  { keyword: "vite", label: "Vite" },
  { keyword: "tailwindcss", label: "Tailwind CSS" },
  { keyword: "@mui/material", label: "Material UI" },
  { keyword: "prisma", label: "Prisma" },
  { keyword: "mongoose", label: "Mongoose" },
  { keyword: "pg", label: "PostgreSQL" },
  { keyword: "zod", label: "Zod" },
  { keyword: "storybook", label: "Storybook" },
  { keyword: "playwright", label: "Playwright" },
  { keyword: "vitest", label: "Vitest" },
  { keyword: "jest", label: "Jest" }
];

const dependencyReasonMap: Record<string, DependencyReason> = {
  next: { label: "Next.js", reason: "framework runtime for routing, rendering, and server/client composition" },
  react: { label: "React", reason: "UI rendering runtime and component model" },
  "@mui/material": { label: "Material UI", reason: "design system and component library" },
  tailwindcss: { label: "Tailwind CSS", reason: "utility-first styling workflow" },
  prisma: { label: "Prisma", reason: "database schema management and ORM access layer" },
  mongoose: { label: "Mongoose", reason: "MongoDB object modeling and persistence layer" },
  pg: { label: "PostgreSQL", reason: "Postgres database connectivity" },
  zod: { label: "Zod", reason: "runtime validation and typed schema enforcement" },
  turbo: { label: "Turborepo", reason: "task orchestration across workspace packages" },
  vitest: { label: "Vitest", reason: "unit and integration testing" },
  jest: { label: "Jest", reason: "test runner and assertion environment" },
  playwright: { label: "Playwright", reason: "end-to-end browser testing" },
  cypress: { label: "Cypress", reason: "browser-based end-to-end testing" },
  storybook: { label: "Storybook", reason: "component exploration and documentation" },
  "@nestjs/core": { label: "NestJS", reason: "structured backend service architecture" },
  express: { label: "Express", reason: "HTTP server and middleware pipeline" }
};

const moduleCatalog = [
  {
    paths: ["src/app", "app"],
    name: "App Router",
    description: "Routed application surface, layouts, page segments, and server/client boundaries."
  },
  {
    paths: ["src/pages", "pages"],
    name: "Pages Router",
    description: "Page-level entry points and route files for the traditional pages-based runtime."
  },
  {
    paths: ["src/components", "components"],
    name: "UI Components",
    description: "Reusable presentation building blocks and screen composition pieces."
  },
  {
    paths: ["src/features", "features"],
    name: "Feature Modules",
    description: "Feature-oriented slices that usually combine domain logic, state, and UI."
  },
  {
    paths: ["src/api", "api", "app/api", "src/app/api"],
    name: "API Layer",
    description: "Request handlers, endpoints, and server interfaces exposed by the application."
  },
  {
    paths: ["src/lib", "lib"],
    name: "Shared Library",
    description: "Cross-cutting helpers, domain utilities, adapters, and integration clients."
  },
  {
    paths: ["src/services", "services"],
    name: "Services",
    description: "Business logic and orchestration across external systems or internal workflows."
  },
  {
    paths: ["src/hooks", "hooks"],
    name: "Hooks",
    description: "Reusable stateful React hooks and interaction logic."
  },
  {
    paths: ["src/store", "store"],
    name: "State",
    description: "Client-side stores, reducers, cached state, or application-wide data containers."
  },
  {
    paths: ["src/styles", "styles", "theme"],
    name: "Styling",
    description: "Theme tokens, global styles, and design-system styling primitives."
  },
  {
    paths: ["prisma"],
    name: "Database Schema",
    description: "Database models and persistence-layer schema definitions."
  },
  {
    paths: ["test", "tests", "__tests__"],
    name: "Tests",
    description: "Automated verification covering behavior, integrations, or regressions."
  },
  {
    paths: ["docs", "documentation"],
    name: "Documentation",
    description: "Architecture notes, setup guides, and supporting written context."
  }
];

function safeParsePackageManifest(payload: string | null | undefined): PackageManifest | null {
  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(payload) as PackageManifest;
  } catch {
    return null;
  }
}

function tryParseJsonLike(payload: string | null | undefined) {
  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(payload) as Record<string, unknown>;
  } catch {
    try {
      const normalized = payload
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "")
        .replace(/,\s*([}\]])/g, "$1");
      return JSON.parse(normalized) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}

function directChildrenOf(directory: string, tree: GitHubTreeEntry[]) {
  return tree
    .filter((entry) => entry.type === "tree" && entry.path.startsWith(`${directory}/`))
    .map((entry) => entry.path)
    .filter((path) => path.split("/").length === directory.split("/").length + 1);
}

function collectPackageManifests(importantFiles: Record<string, string | null>) {
  return Object.entries(importantFiles)
    .filter(([path]) => path.endsWith("package.json"))
    .map(([path, content]) => ({
      path,
      manifest: safeParsePackageManifest(content)
    }))
    .filter((entry): entry is { path: string; manifest: PackageManifest } => Boolean(entry.manifest));
}

function dependencySet(manifests: Array<{ path: string; manifest: PackageManifest }>) {
  return new Set(
    manifests.flatMap(({ manifest }) =>
      Object.keys({
        ...(manifest.dependencies ?? {}),
        ...(manifest.devDependencies ?? {}),
        ...(manifest.peerDependencies ?? {})
      })
    )
  );
}

function detectPackageManager(rootManifest: PackageManifest | null, treePaths: Set<string>) {
  if (rootManifest?.packageManager?.startsWith("pnpm")) {
    return "pnpm";
  }

  if (rootManifest?.packageManager?.startsWith("yarn")) {
    return "yarn";
  }

  if (rootManifest?.packageManager?.startsWith("bun")) {
    return "bun";
  }

  if (treePaths.has("pnpm-lock.yaml")) {
    return "pnpm";
  }

  if (treePaths.has("yarn.lock")) {
    return "yarn";
  }

  if (treePaths.has("bun.lockb") || treePaths.has("bun.lock")) {
    return "bun";
  }

  return "npm";
}

function detectStack(
  manifests: Array<{ path: string; manifest: PackageManifest }>,
  languages: string[],
  treePaths: Set<string>,
  readme: string | null
) {
  const dependencies = dependencySet(manifests);
  const detected = frameworkMatchers
    .filter((matcher) => dependencies.has(matcher.keyword))
    .map((matcher) => matcher.label);

  if (treePaths.has("next.config.ts") || treePaths.has("next.config.js") || treePaths.has("src/app") || treePaths.has("app")) {
    detected.push("Next.js");
  }

  if (treePaths.has("vite.config.ts") || treePaths.has("vite.config.js")) {
    detected.push("Vite");
  }

  if (treePaths.has("pnpm-workspace.yaml") || treePaths.has("turbo.json")) {
    detected.push("Monorepo tooling");
  }

  if (treePaths.has("prisma/schema.prisma")) {
    detected.push("Prisma");
  }

  if (readme?.toLowerCase().includes("docker")) {
    detected.push("Docker");
  }

  return uniqueStrings([...detected, ...languages.slice(0, 4)]);
}

function detectEntryPoints(treePaths: Set<string>) {
  const candidates = [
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
    "main.ts",
    "main.js",
    "server.ts",
    "server.js",
    "index.ts",
    "index.js"
  ];

  return candidates.filter((path) => treePaths.has(path)).slice(0, 6);
}

function scoreInterestingFile(path: string) {
  const fileName = path.split("/").at(-1) ?? path;

  if (/package\.json$/i.test(fileName)) return 100;
  if (/README\.md$/i.test(fileName)) return 95;
  if (/(layout|page|route|index|main|server)\.(ts|tsx|js|jsx)$/i.test(fileName)) return 90;
  if (/(schema\.prisma|tsconfig\.json|next\.config\.(js|ts|mjs)|turbo\.json|pnpm-workspace\.yaml|docker-compose\.yml|compose\.yaml)$/i.test(fileName)) return 88;
  return 50;
}

function detectModules(
  tree: GitHubTreeEntry[],
  importantFiles: Record<string, string | null>
): ArchitectureModule[] {
  const directories = new Set(tree.filter((entry) => entry.type === "tree").map((entry) => entry.path));
  const blobPaths = tree.filter((entry) => entry.type === "blob").map((entry) => entry.path);
  const modules: ArchitectureModule[] = [];

  for (const appDirectory of directChildrenOf("apps", tree)) {
    const relatedFiles = blobPaths
      .filter((path) => path.startsWith(`${appDirectory}/`))
      .sort((left, right) => scoreInterestingFile(right) - scoreInterestingFile(left))
      .slice(0, 3);

    modules.push({
      name: humanizeSegment(appDirectory.split("/").at(-1) ?? appDirectory),
      description: "Deployable application surface inside a monorepo layout.",
      paths: [appDirectory],
      evidence: relatedFiles.map((path) => path.replace(`${appDirectory}/`, "")),
      fileCount: blobPaths.filter((path) => path.startsWith(`${appDirectory}/`)).length
    });
  }

  for (const packageDirectory of directChildrenOf("packages", tree)) {
    const relatedFiles = blobPaths
      .filter((path) => path.startsWith(`${packageDirectory}/`))
      .sort((left, right) => scoreInterestingFile(right) - scoreInterestingFile(left))
      .slice(0, 3);

    modules.push({
      name: humanizeSegment(packageDirectory.split("/").at(-1) ?? packageDirectory),
      description: "Shared package or internal library exposed for reuse across the repository.",
      paths: [packageDirectory],
      evidence: relatedFiles.map((path) => path.replace(`${packageDirectory}/`, "")),
      fileCount: blobPaths.filter((path) => path.startsWith(`${packageDirectory}/`)).length
    });
  }

  for (const definition of moduleCatalog) {
    const matches = definition.paths.filter((path) => directories.has(path));

    if (matches.length > 0) {
      const sampleFiles = blobPaths
        .filter((path) => matches.some((match) => path.startsWith(`${match}/`) || path === match))
        .sort((left, right) => scoreInterestingFile(right) - scoreInterestingFile(left))
        .slice(0, 3);

      modules.push({
        name: definition.name,
        description: definition.description,
        paths: matches,
        evidence: sampleFiles,
        fileCount: blobPaths.filter((path) => matches.some((match) => path.startsWith(`${match}/`))).length
      });
    }
  }

  const deduped = modules.filter(
    (module, index, list) => list.findIndex((candidate) => candidate.name === module.name) === index
  );

  return deduped
    .map((module) => ({
      ...module,
      evidence: uniqueStrings([
        ...module.evidence,
        ...module.paths
          .map((path) => Object.keys(importantFiles).find((filePath) => filePath.startsWith(`${path}/`)))
          .filter(Boolean)
      ]).slice(0, 4)
    }))
    .sort((left, right) => (right.fileCount ?? 0) - (left.fileCount ?? 0));
}

function summarizePackageJson(path: string, manifest: PackageManifest | null) {
  if (!manifest) {
    return `${path}: package metadata file.`;
  }

  const dependencyCount = Object.keys(manifest.dependencies ?? {}).length;
  const scriptCount = Object.keys(manifest.scripts ?? {}).length;
  const workspaceSignal = manifest.workspaces ? " Declares workspace packages." : "";

  return compactText(
    `${path}: package manifest for ${manifest.name ?? humanizeSegment(path.split("/").slice(-2, -1)[0] ?? "repository")} with ${dependencyCount} runtime dependencies and ${scriptCount} scripts.${workspaceSignal}`,
    220
  );
}

function summarizeTsConfig(path: string, content: string) {
  const parsed = tryParseJsonLike(content);
  const compilerOptions = (parsed?.compilerOptions as Record<string, unknown> | undefined) ?? {};
  const aliasCount = compilerOptions.paths && typeof compilerOptions.paths === "object" ? Object.keys(compilerOptions.paths).length : 0;
  const strict = compilerOptions.strict === true ? "Strict mode enabled." : "Strict mode not clearly enabled.";
  const baseUrl =
    typeof compilerOptions.baseUrl === "string" ? ` Base URL: ${compilerOptions.baseUrl}.` : "";

  return compactText(`${path}: TypeScript configuration. ${strict}${aliasCount ? ` ${aliasCount} path alias groups configured.` : ""}${baseUrl}`, 220);
}

function summarizeNextConfig(path: string, content: string) {
  const signals = [];

  if (/output\s*:\s*["']standalone["']/.test(content)) {
    signals.push("standalone output");
  }

  if (/images\s*:/.test(content)) {
    signals.push("custom image handling");
  }

  if (/(rewrites|redirects|headers)\s*\(/.test(content)) {
    signals.push("custom routing/network config");
  }

  if (/experimental\s*:/.test(content)) {
    signals.push("experimental Next.js options");
  }

  return compactText(
    `${path}: framework configuration file${signals.length ? ` with ${signals.join(", ")}.` : "."}`,
    220
  );
}

function summarizeEnvExample(path: string, content: string) {
  const envVars = [...new Set(Array.from(content.matchAll(/^\s*([A-Z][A-Z0-9_]+)\s*=/gm), (match) => match[1]))];

  return compactText(
    `${path}: environment contract file${envVars.length ? ` exposing variables such as ${envVars.slice(0, 5).join(", ")}.` : "."}`,
    220
  );
}

function summarizeRouteFile(path: string, content: string) {
  const methods = [...new Set(Array.from(content.matchAll(/export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\b/g), (match) => match[1]))];

  return compactText(
    `${path}: request handler${methods.length ? ` implementing ${methods.join(", ")} methods.` : "."}`,
    220
  );
}

function summarizePrismaSchema(path: string, content: string) {
  const models = Array.from(content.matchAll(/^\s*model\s+(\w+)/gm), (match) => match[1]);

  return compactText(
    `${path}: Prisma data model${models.length ? ` with models ${models.slice(0, 5).join(", ")}.` : "."}`,
    220
  );
}

function summarizeSourceEntry(path: string, content: string) {
  const defaultExport = /export\s+default\s+(function|class)\s+(\w+)/.exec(content);
  const routeSegment = path.includes("app/") || path.includes("pages/");
  const providerSignal = /(ThemeProvider|QueryClientProvider|SessionProvider|Provider)/.test(content);
  const apiSignal = /(fetch\(|axios|useQuery|useMutation)/.test(content);

  return compactText(
    `${path}: ${routeSegment ? "runtime entry or route surface" : "source entry file"}${defaultExport?.[2] ? ` exporting ${defaultExport[2]}` : ""}${providerSignal ? ", wiring providers" : ""}${apiSignal ? ", and touching async data flows" : ""}.`,
    220
  );
}

function summarizeMarkdown(path: string, content: string) {
  const paragraph = extractFirstParagraph(content);
  return compactText(`${path}: ${paragraph || "documentation and project guidance."}`, 220);
}

function summarizeGenericFile(path: string) {
  return `${path}: high-signal repository file included in the analysis context.`;
}

function summarizeFileDigest(path: string, content: string | null) {
  if (!content) {
    return summarizeGenericFile(path);
  }

  if (path.endsWith("package.json")) {
    return summarizePackageJson(path, safeParsePackageManifest(content));
  }

  if (path.endsWith("tsconfig.json")) {
    return summarizeTsConfig(path, content);
  }

  if (/next\.config\.(js|ts|mjs)$/.test(path)) {
    return summarizeNextConfig(path, content);
  }

  if (path === ".env.example") {
    return summarizeEnvExample(path, content);
  }

  if (/schema\.prisma$/.test(path)) {
    return summarizePrismaSchema(path, content);
  }

  if (/\/route\.(ts|tsx|js|jsx)$/.test(path) || /(^|\/)api\/.+\.(ts|tsx|js|jsx)$/.test(path)) {
    return summarizeRouteFile(path, content);
  }

  if (/\.(md|mdx)$/i.test(path)) {
    return summarizeMarkdown(path, content);
  }

  if (/(layout|page|index|main|server)\.(ts|tsx|js|jsx)$/.test(path)) {
    return summarizeSourceEntry(path, content);
  }

  return summarizeGenericFile(path);
}

function buildFileDigests(importantFiles: Record<string, string | null>) {
  return Object.entries(importantFiles)
    .filter(([, content]) => content !== null)
    .map(([path, content]) => ({
      path,
      summary: summarizeFileDigest(path, content)
    }))
    .slice(0, 14);
}

function detectProjectType(
  stack: string[],
  treePaths: Set<string>,
  manifests: Array<{ path: string; manifest: PackageManifest }>
) {
  const rootManifest = manifests.find(({ path }) => path === "package.json")?.manifest ?? null;
  const hasAppsPackages = treePaths.has("apps") || treePaths.has("packages");
  const hasApi = treePaths.has("app/api") || treePaths.has("src/app/api") || treePaths.has("api") || treePaths.has("pages/api");
  const hasBin = Boolean(rootManifest?.bin);

  if (hasAppsPackages) {
    return "monorepo with deployable apps and shared packages";
  }

  if (stack.includes("Next.js") && hasApi) {
    return "full-stack web application with UI and server endpoints";
  }

  if (stack.includes("Next.js") || stack.includes("React")) {
    return "web application with a routed frontend surface";
  }

  if (stack.includes("NestJS") || stack.includes("Express")) {
    return "backend service or API-oriented Node.js application";
  }

  if (hasBin) {
    return "CLI or developer tooling package";
  }

  return "software project structured around source modules, tooling, and runtime entry files";
}

function detectWorkspaceLayout(
  rootManifest: PackageManifest | null,
  treePaths: Set<string>,
  modules: ArchitectureModule[]
) {
  if (treePaths.has("apps") && treePaths.has("packages")) {
    return "Root-level monorepo split into deployable apps and reusable packages.";
  }

  if (rootManifest?.workspaces) {
    return "Workspace repository orchestrated from the root package manifest.";
  }

  if (modules.some((module) => module.name === "App Router")) {
    return "Single application repository organized around the App Router directory structure.";
  }

  if (modules.some((module) => module.name === "Pages Router")) {
    return "Single application repository organized around a pages-based route structure.";
  }

  return undefined;
}

function buildRuntimeTargets(projectType: string, stack: string[], treePaths: Set<string>, manifests: Array<{ path: string; manifest: PackageManifest }>) {
  const targets = [projectType];
  const rootManifest = manifests.find(({ path }) => path === "package.json")?.manifest ?? null;

  if (stack.includes("Next.js") || stack.includes("React")) {
    targets.push("browser-facing UI experience");
  }

  if (treePaths.has("app/api") || treePaths.has("src/app/api") || treePaths.has("api") || treePaths.has("pages/api")) {
    targets.push("server endpoints and request handlers");
  }

  if (treePaths.has("packages") || rootManifest?.workspaces) {
    targets.push("shared internal packages or reusable libraries");
  }

  if (rootManifest?.bin) {
    targets.push("command-line tooling entry point");
  }

  return uniqueStrings(targets);
}

function buildDependencyHighlights(manifests: Array<{ path: string; manifest: PackageManifest }>) {
  const dependencies = [...dependencySet(manifests)];

  return dependencies
    .filter((dependency) => dependencyReasonMap[dependency])
    .slice(0, 8)
    .map((dependency) => {
      const detail = dependencyReasonMap[dependency];
      return `${detail.label}: ${detail.reason}.`;
    });
}

function buildScriptHighlights(rootManifest: PackageManifest | null) {
  const scripts = rootManifest?.scripts ?? {};
  const priorityOrder = ["dev", "build", "start", "test", "lint", "typecheck", "storybook", "e2e"];

  const prioritized = priorityOrder
    .filter((scriptName) => scripts[scriptName])
    .map((scriptName) => `${scriptName}: ${compactText(scripts[scriptName] ?? "", 90)}`);

  const extra = Object.entries(scripts)
    .filter(([scriptName]) => !priorityOrder.includes(scriptName) && /^(db|migrate|seed|prepare|format|check)/.test(scriptName))
    .slice(0, 3)
    .map(([scriptName, command]) => `${scriptName}: ${compactText(command, 90)}`);

  return [...prioritized, ...extra];
}

function buildDocumentationSignals(readme: string | null, treePaths: Set<string>, importantFiles: Record<string, string | null>) {
  return uniqueStrings([
    readme ? "README available with first-contact project context." : null,
    treePaths.has("docs") || treePaths.has("documentation") ? "Dedicated documentation directory present." : null,
    Object.keys(importantFiles).some((path) => /CONTRIBUTING\.md$/i.test(path))
      ? "Contribution guidance is available."
      : null,
    Object.keys(importantFiles).some((path) => /(architecture|ARCHITECTURE)\.md$/i.test(path))
      ? "Architecture-oriented documentation is present."
      : null,
    Object.keys(importantFiles).some((path) => path.includes("storybook"))
      ? "Storybook-related files suggest documented UI components."
      : null
  ]);
}

function buildCoreInsights(
  projectType: string,
  stack: string[],
  modules: ArchitectureModule[],
  entryPoints: string[],
  packageManager: string,
  documentationSignals: string[]
) {
  return uniqueStrings([
    `This repository most likely behaves as a ${projectType}.`,
    stack.length > 0 ? `The dominant technology signals point to ${stack.slice(0, 5).join(", ")}.` : null,
    entryPoints[0] ? `The first runtime surface to inspect is ${entryPoints[0]}.` : "No obvious conventional entry point was found from naming alone.",
    modules.length > 0 ? `The main structural layers are ${modules.slice(0, 4).map((module) => module.name).join(", ")}.` : null,
    `The repository appears to be operated through ${packageManager}.`,
    documentationSignals[0] ?? null
  ]).slice(0, 6);
}

function buildOverviewSummary(
  metadata: GitHubRepository,
  probablePurpose: string,
  projectType: string,
  stack: string[],
  modules: ArchitectureModule[],
  runtimeTargets: string[]
) {
  return compactText(
    `${metadata.name} appears to be ${probablePurpose}. It most likely fits the shape of a ${projectType}. The strongest technology signals are ${stack.slice(0, 5).join(", ") || "not obvious from the fetched files"}. Runtime concerns appear to cover ${runtimeTargets.slice(0, 3).join(", ") || "a single application surface"}, while major structural areas include ${modules.slice(0, 4).map((module) => module.name).join(", ") || "a compact set of source directories"}.`,
    520
  );
}

function buildArchitectureSummary(
  entryPoints: string[],
  modules: ArchitectureModule[],
  stack: string[],
  runtimeModel: string[],
  configFiles: string[]
) {
  const entrySummary =
    entryPoints.length > 0
      ? `Likely runtime entry files include ${entryPoints.map((entry) => `\`${entry}\``).join(", ")}.`
      : "No obvious conventional runtime entry file was detected from filenames alone.";

  const moduleSummary =
    modules.length > 0
      ? `The repository splits responsibilities across ${modules.slice(0, 5).map((module) => module.name).join(", ")}.`
      : "The repository structure does not expose clean high-level module boundaries.";

  const runtimeSummary = runtimeModel.length > 0 ? `${runtimeModel.slice(0, 3).join(" ")}` : "";
  const configSummary = configFiles.length > 0 ? ` Key config files include ${configFiles.slice(0, 4).join(", ")}.` : "";
  const stackPrefix = stack.includes("Next.js")
    ? "The structure suggests a Next.js-centric application."
    : stack.includes("NestJS") || stack.includes("Express")
      ? "The structure suggests a server-oriented Node.js application."
      : "The structure suggests a convention-based application layout.";

  return compactText(`${stackPrefix} ${entrySummary} ${moduleSummary} ${runtimeSummary}${configSummary}`, 560);
}

function inferPurpose(metadata: GitHubRepository, readme: string | null, stack: string[]) {
  if (metadata.description) {
    return metadata.description;
  }

  const readmeParagraph = extractFirstParagraph(readme ?? undefined);

  if (readmeParagraph) {
    return compactText(readmeParagraph, 220);
  }

  if (stack.includes("Next.js") || stack.includes("React")) {
    return "a web application or developer-facing product with a routed user interface";
  }

  if (stack.includes("Express") || stack.includes("NestJS")) {
    return "a service-oriented Node.js backend or API project";
  }

  return "a software project organized around conventional source modules and shared tooling";
}

function buildReadingOrder(
  entryPoints: string[],
  modules: ArchitectureModule[],
  treePaths: Set<string>,
  importantFiles: string[],
  fileDigests: Array<{ path: string; summary: string }>
) {
  return uniqueStrings([
    treePaths.has("README.md") ? "README.md to establish product intent and local setup assumptions" : null,
    importantFiles.find((path) => path.endsWith("package.json"))
      ? "package.json to inspect scripts, dependencies, and workspace conventions"
      : null,
    ...entryPoints.map((path) => `${path} to understand the runtime boot path and top-level composition`),
    ...modules.slice(0, 3).map((module) => `${module.paths[0]} for the ${module.name.toLowerCase()} layer`),
    fileDigests.find((item) => item.path.endsWith("tsconfig.json"))
      ? "tsconfig.json to understand aliases, strictness, and code-organization assumptions"
      : null,
    treePaths.has("test") || treePaths.has("tests") ? "tests to verify expected behavior and critical paths" : null
  ]).slice(0, 8);
}

function buildSetupNotes(
  readme: string | null,
  treePaths: Set<string>,
  rootManifest: PackageManifest | null,
  packageManager: string,
  fileDigests: Array<{ path: string; summary: string }>
) {
  return uniqueStrings([
    rootManifest?.engines?.node ? `Node engine requirement appears to be ${rootManifest.engines.node}.` : null,
    treePaths.has(".env.example") ? "Review `.env.example` before running the project locally." : null,
    treePaths.has("docker-compose.yml") || treePaths.has("compose.yaml")
      ? "A local services stack appears to be available through Docker Compose."
      : null,
    readme?.toLowerCase().includes("database") ? "The README hints at a database dependency or data-service setup." : null,
    readme?.toLowerCase().includes("vercel") ? "Deployment or environment assumptions may be oriented around Vercel." : null,
    fileDigests.find((item) => item.path === "pnpm-workspace.yaml" || item.path === "turbo.json")
      ? `This repository likely expects ${packageManager} commands from the workspace root.`
      : null
  ]);
}

function buildPrerequisites(
  rootManifest: PackageManifest | null,
  treePaths: Set<string>,
  stack: string[],
  packageManager: string
) {
  return uniqueStrings([
    `${packageManager} installed locally for dependency and script management.`,
    rootManifest?.engines?.node ? `Node.js version matching ${rootManifest.engines.node}.` : "A current Node.js runtime.",
    treePaths.has(".env.example") ? "Environment variables copied from `.env.example`." : null,
    stack.includes("Prisma") ? "Database access configured before running data-dependent flows." : null,
    treePaths.has("docker-compose.yml") || treePaths.has("compose.yaml")
      ? "Docker available if the project relies on local service containers."
      : null
  ]);
}

function buildVerificationSteps(rootManifest: PackageManifest | null, packageManager: string) {
  const scripts = rootManifest?.scripts ?? {};
  const prefix = packageManager === "npm" ? "npm run" : packageManager;

  return uniqueStrings([
    scripts.dev ? `${prefix} ${packageManager === "npm" ? "dev" : "dev"} and confirm the main app boots successfully.` : null,
    scripts.test ? `${prefix} ${packageManager === "npm" ? "test" : "test"} to validate automated checks.` : null,
    scripts.lint ? `${prefix} ${packageManager === "npm" ? "lint" : "lint"} for code-quality verification.` : null,
    scripts.typecheck ? `${prefix} ${packageManager === "npm" ? "typecheck" : "typecheck"} for static type validation.` : null,
    scripts.build ? `${prefix} ${packageManager === "npm" ? "build" : "build"} to verify production compilation.` : null
  ]).slice(0, 5);
}

function buildCommonPitfalls(
  treePaths: Set<string>,
  rootManifest: PackageManifest | null,
  stack: string[],
  modules: ArchitectureModule[]
) {
  return uniqueStrings([
    treePaths.has(".env.example") ? "The project likely depends on local environment variables that are not committed." : null,
    rootManifest?.workspaces || treePaths.has("pnpm-workspace.yaml")
      ? "Workspace scripts may need to be run from the repository root, not from nested packages."
      : null,
    stack.includes("Prisma") ? "Database schema or generated client artifacts may need to be synchronized before the app works fully." : null,
    modules.some((module) => module.name === "App Router") && modules.some((module) => module.name === "API Layer")
      ? "Both UI routes and API route handlers may be colocated, so runtime behavior spans server and client concerns."
      : null
  ]);
}

function buildRuntimeModel(
  stack: string[],
  treePaths: Set<string>,
  modules: ArchitectureModule[],
  rootManifest: PackageManifest | null
) {
  return uniqueStrings([
    stack.includes("Next.js") && modules.some((module) => module.name === "App Router")
      ? "Request-driven application with an App Router-style page and layout hierarchy."
      : null,
    stack.includes("Next.js") && modules.some((module) => module.name === "API Layer")
      ? "Server route handlers appear to be colocated with the application runtime."
      : null,
    modules.some((module) => module.paths.some((path) => path.startsWith("apps/")))
      ? "Multiple deployable app surfaces are orchestrated from a shared workspace."
      : null,
    modules.some((module) => module.paths.some((path) => path.startsWith("packages/")))
      ? "Shared packages provide internal libraries or reusable runtime capabilities."
      : null,
    Boolean(rootManifest?.bin) ? "The package also exposes a command-line entry point." : null,
    treePaths.has("server.ts") || treePaths.has("server.js") ? "A custom server file suggests explicit backend bootstrapping." : null
  ]);
}

function buildConventions(
  treePaths: Set<string>,
  modules: ArchitectureModule[],
  fileDigests: Array<{ path: string; summary: string }>
) {
  return uniqueStrings([
    modules.some((module) => module.name === "App Router") ? "Routing follows an app-directory convention." : null,
    modules.some((module) => module.name === "Pages Router") ? "Routing follows a pages-directory convention." : null,
    treePaths.has("src") ? "Primary source code is grouped under `src/`." : null,
    modules.some((module) => module.name === "Feature Modules") ? "Feature-oriented source grouping is present." : null,
    modules.some((module) => module.name === "Shared Library") ? "Cross-cutting logic is centralized in a shared library layer." : null,
    modules.some((module) => module.name === "Hooks") ? "Behavior is partially decomposed into reusable hooks." : null,
    fileDigests.some((item) => item.path.endsWith("tsconfig.json") && item.summary.includes("path alias"))
      ? "TypeScript path aliases are configured for import ergonomics."
      : null
  ]);
}

function buildConfigFiles(importantFiles: string[]) {
  return importantFiles
    .filter((path) =>
      /(^|\/)(package\.json|pnpm-workspace\.yaml|turbo\.json|tsconfig\.json|next\.config\.(js|ts|mjs)|docker-compose\.yml|compose\.yaml|schema\.prisma|\.env\.example)$/i.test(
        path
      )
    )
    .slice(0, 8);
}

function buildTestingAndQuality(
  manifests: Array<{ path: string; manifest: PackageManifest }>,
  treePaths: Set<string>
) {
  const dependencies = dependencySet(manifests);
  const rootManifest = manifests.find(({ path }) => path === "package.json")?.manifest ?? null;
  const scripts = rootManifest?.scripts ?? {};

  return uniqueStrings([
    treePaths.has("test") || treePaths.has("tests") || treePaths.has("__tests__")
      ? "Test directories are present in the repository tree."
      : null,
    dependencies.has("vitest") ? "Vitest appears to cover unit or integration tests." : null,
    dependencies.has("jest") ? "Jest appears to be part of the verification stack." : null,
    dependencies.has("playwright") ? "Playwright appears to cover browser or end-to-end flows." : null,
    dependencies.has("cypress") ? "Cypress appears to cover browser automation tests." : null,
    scripts.lint ? "A lint script is available for code-quality enforcement." : null,
    scripts.typecheck ? "A typecheck script is available for static validation." : null
  ]);
}

function buildDataAndInfra(
  manifests: Array<{ path: string; manifest: PackageManifest }>,
  treePaths: Set<string>,
  readme: string | null
) {
  const dependencies = dependencySet(manifests);

  return uniqueStrings([
    dependencies.has("prisma") || treePaths.has("prisma")
      ? "Prisma-based database modeling is present."
      : null,
    dependencies.has("mongoose") ? "MongoDB access likely flows through Mongoose." : null,
    dependencies.has("pg") ? "PostgreSQL connectivity is likely part of the runtime." : null,
    treePaths.has(".env.example") ? "Environment configuration is formalized through `.env.example`." : null,
    treePaths.has("docker-compose.yml") || treePaths.has("compose.yaml")
      ? "Local infrastructure may be started through Docker Compose."
      : null,
    readme?.toLowerCase().includes("vercel") ? "Deployment guidance appears to reference Vercel." : null
  ]);
}

function describePathRole(path: string) {
  if (path === "README.md") {
    return "Primary intent, setup, and orientation document.";
  }

  if (path.endsWith("package.json")) {
    return "Scripts, runtime dependencies, and package metadata.";
  }

  if (path.includes("app/api") || path.startsWith("api/") || path.includes("/api/")) {
    return "Server endpoints or route handlers shaping backend behavior.";
  }

  if (path.includes("components")) {
    return "Reusable UI or view composition layer.";
  }

  if (path.includes("lib") || path.includes("utils")) {
    return "Shared helper or domain utility layer.";
  }

  if (path.includes("tests") || path.includes("__tests__") || path.includes("test/")) {
    return "Automated verification and regression coverage.";
  }

  if (path.endsWith("next.config.ts") || path.endsWith("next.config.js") || path.endsWith("next.config.mjs")) {
    return "Framework configuration and build-time behavior.";
  }

  if (path.endsWith("tsconfig.json")) {
    return "TypeScript compiler and module-resolution configuration.";
  }

  if (path === ".env.example") {
    return "Environment-variable contract for local and deployed setups.";
  }

  if (path.includes("pages") || path.includes("app")) {
    return "Likely runtime entry or routed user-facing surface.";
  }

  return "Important repository component surfaced by the heuristic analyzer.";
}

function detectKeyComponents(
  treePaths: Set<string>,
  modules: ArchitectureModule[],
  importantFiles: string[],
  fileDigests: Array<{ path: string; summary: string }>
) {
  const baseCandidates = uniqueStrings([
    treePaths.has("README.md") ? "README.md" : null,
    ...importantFiles,
    ...modules.flatMap((module) => module.paths)
  ]);

  return baseCandidates.slice(0, 10).map((path) => {
    const digest = fileDigests.find((item) => item.path === path);
    const relatedModule = modules.find((module) => module.paths.includes(path) || module.paths.some((modulePath) => path.startsWith(`${modulePath}/`)));

    return {
      name: humanizeSegment(path.split("/").at(-1) ?? path),
      path,
      role: describePathRole(path),
      whyItMatters:
        digest?.summary ??
        (relatedModule ? `${path} sits inside the ${relatedModule.name.toLowerCase()} area, which is central to repository behavior.` : undefined),
      signals: uniqueStrings([
        relatedModule ? `Connected to the ${relatedModule.name} module.` : null,
        digest?.summary ?? null
      ]).slice(0, 2)
    };
  });
}

function buildRelationships(modules: ArchitectureModule[]) {
  const findModule = (name: string) => modules.find((module) => module.name === name);
  const relationships = [];

  if (findModule("App Router") && findModule("UI Components")) {
    relationships.push({ source: "App Router", target: "UI Components", label: "composes" });
  }

  if (findModule("Pages Router") && findModule("UI Components")) {
    relationships.push({ source: "Pages Router", target: "UI Components", label: "renders" });
  }

  if (findModule("App Router") && findModule("API Layer")) {
    relationships.push({ source: "App Router", target: "API Layer", label: "calls" });
  }

  if (findModule("API Layer") && findModule("Services")) {
    relationships.push({ source: "API Layer", target: "Services", label: "delegates to" });
  }

  if (findModule("Feature Modules") && findModule("Shared Library")) {
    relationships.push({ source: "Feature Modules", target: "Shared Library", label: "relies on" });
  }

  if (findModule("UI Components") && findModule("Hooks")) {
    relationships.push({ source: "UI Components", target: "Hooks", label: "uses" });
  }

  const monorepoApps = modules.filter((module) => module.paths.some((path) => path.startsWith("apps/")));
  const monorepoPackages = modules.filter((module) => module.paths.some((path) => path.startsWith("packages/")));

  if (monorepoApps.length > 0 && monorepoPackages.length > 0) {
    relationships.push({
      source: monorepoApps[0].name,
      target: monorepoPackages[0].name,
      label: "depends on shared package(s)"
    });
  }

  if (findModule("Tests")) {
    const target = findModule("App Router")?.name ?? findModule("Pages Router")?.name ?? modules[0]?.name;

    if (target) {
      relationships.push({ source: "Tests", target, label: "verifies" });
    }
  }

  if (relationships.length === 0 && modules.length > 1) {
    for (let index = 0; index < Math.min(modules.length - 1, 5); index += 1) {
      relationships.push({
        source: modules[index].name,
        target: modules[index + 1].name,
        label: "connects to"
      });
    }
  }

  return relationships;
}

function buildQuickStart(rootManifest: PackageManifest | null, treePaths: Set<string>) {
  const packageManager = detectPackageManager(rootManifest, treePaths);
  const scripts = rootManifest?.scripts ?? {};
  const installCommand = `${packageManager} install`;
  const commandFor = (scriptName: string) =>
    packageManager === "npm" ? `npm run ${scriptName}` : `${packageManager} ${scriptName}`;

  return uniqueStrings([
    installCommand,
    scripts.dev ? commandFor("dev") : null,
    scripts.build ? commandFor("build") : null,
    scripts.test ? commandFor("test") : null,
    scripts.lint ? commandFor("lint") : null
  ]).slice(0, 5);
}

export function buildHeuristicAnalysis(context: HeuristicContext): RepoAnalysis {
  const treePaths = new Set(context.tree.map((entry) => entry.path));
  const importantFileNames = Object.keys(context.importantFiles).filter((path) => context.importantFiles[path] !== null);
  const manifests = collectPackageManifests(context.importantFiles);
  const rootManifest = manifests.find(({ path }) => path === "package.json")?.manifest ?? manifests[0]?.manifest ?? null;
  const stack = detectStack(manifests, context.languages, treePaths, context.readme);
  const entryPoints = detectEntryPoints(treePaths);
  const fileDigests = buildFileDigests(context.importantFiles);
  const modules = detectModules(context.tree, context.importantFiles);
  const probablePurpose = inferPurpose(context.metadata, context.readme, stack);
  const packageManager = detectPackageManager(rootManifest, treePaths);
  const projectType = detectProjectType(stack, treePaths, manifests);
  const workspaceLayout = detectWorkspaceLayout(rootManifest, treePaths, modules);
  const runtimeTargets = buildRuntimeTargets(projectType, stack, treePaths, manifests);
  const dependencyHighlights = buildDependencyHighlights(manifests);
  const scriptHighlights = buildScriptHighlights(rootManifest);
  const documentationSignals = buildDocumentationSignals(context.readme, treePaths, context.importantFiles);
  const runtimeModel = buildRuntimeModel(stack, treePaths, modules, rootManifest);
  const configFiles = buildConfigFiles(importantFileNames);
  const conventions = buildConventions(treePaths, modules, fileDigests);
  const testingAndQuality = buildTestingAndQuality(manifests, treePaths);
  const dataAndInfra = buildDataAndInfra(manifests, treePaths, context.readme);
  const keyComponents = detectKeyComponents(treePaths, modules, importantFileNames, fileDigests);
  const relationships = buildRelationships(modules);

  return RepoAnalysisSchema.parse({
    repo: {
      name: context.metadata.name,
      owner: context.metadata.owner.login,
      url: context.normalizedUrl,
      description: context.metadata.description ?? undefined,
      stars: context.metadata.stargazers_count,
      forks: context.metadata.forks_count,
      primaryLanguage: context.metadata.language ?? undefined,
      languages: context.languages
    },
    overview: {
      summary: buildOverviewSummary(context.metadata, probablePurpose, projectType, stack, modules, runtimeTargets),
      probablePurpose,
      stack,
      projectType,
      packageManager,
      workspaceLayout,
      runtimeTargets,
      dependencyHighlights,
      scriptHighlights,
      documentationSignals,
      coreInsights: buildCoreInsights(projectType, stack, modules, entryPoints, packageManager, documentationSignals)
    },
    architecture: {
      summary: buildArchitectureSummary(entryPoints, modules, stack, runtimeModel, configFiles),
      entryPoints,
      modules,
      runtimeModel,
      conventions,
      configFiles,
      testingAndQuality,
      dataAndInfra
    },
    keyComponents,
    relationships,
    onboarding: {
      quickStart: buildQuickStart(rootManifest, treePaths),
      readingOrder: buildReadingOrder(entryPoints, modules, treePaths, importantFileNames, fileDigests),
      firstThingsToInspect: uniqueStrings([
        context.metadata.description ? "Repository description and README to confirm product scope" : null,
        entryPoints[0] ? `${entryPoints[0]} as the likely runtime entry surface` : null,
        modules[0] ? `${modules[0].paths[0]} as the largest structural layer` : null,
        keyComponents[0] ? `${keyComponents[0].path} as a high-signal architectural landmark` : null
      ]),
      setupNotes: buildSetupNotes(context.readme, treePaths, rootManifest, packageManager, fileDigests),
      prerequisites: buildPrerequisites(rootManifest, treePaths, stack, packageManager),
      verificationSteps: buildVerificationSteps(rootManifest, packageManager),
      commonPitfalls: buildCommonPitfalls(treePaths, rootManifest, stack, modules)
    },
    raw: {
      readme: context.readme ?? undefined,
      importantFiles: importantFileNames,
      fileDigests
    }
  });
}
