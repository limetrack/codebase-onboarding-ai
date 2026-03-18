import type { RepoAnalysis } from "@/types/analysis";

function renderList(items: string[]) {
  return items.length ? items.map((item) => `- ${item}`).join("\n") : "- No strong signal detected.";
}

export function buildAnalysisMarkdown(repoUrl: string, analysis: RepoAnalysis) {
  return [
    `# ${analysis.repo.owner}/${analysis.repo.name}`,
    "",
    `Source URL: ${analysis.repo.url}`,
    `Workspace URL: /analyze?repo=${encodeURIComponent(repoUrl)}`,
    "",
    "## Project Overview",
    "",
    analysis.overview.summary,
    "",
    `Probable purpose: ${analysis.overview.probablePurpose}`,
    "",
    "### Stack",
    renderList(analysis.overview.stack),
    "",
    "### Core Insights",
    renderList(analysis.overview.coreInsights),
    "",
    "## Architecture",
    "",
    analysis.architecture.summary,
    "",
    "### Entry Points",
    renderList(analysis.architecture.entryPoints),
    "",
    "### Modules",
    ...(analysis.architecture.modules.length
      ? analysis.architecture.modules.flatMap((module) => [
          `- ${module.name}: ${module.description}`,
          ...(module.paths.length ? [`  Paths: ${module.paths.join(", ")}`] : []),
          ...(module.evidence.length ? [`  Evidence: ${module.evidence.join(" | ")}`] : [])
        ])
      : ["- No strong module segmentation detected."]),
    "",
    "## Onboarding Guide",
    "",
    "### Quick Start",
    renderList(analysis.onboarding.quickStart),
    "",
    "### Reading Order",
    renderList(analysis.onboarding.readingOrder),
    "",
    "### Inspect First",
    renderList(analysis.onboarding.firstThingsToInspect),
    "",
    "### Setup Notes",
    renderList(analysis.onboarding.setupNotes),
    "",
    "### Verification Steps",
    renderList(analysis.onboarding.verificationSteps),
    "",
    "### Common Pitfalls",
    renderList(analysis.onboarding.commonPitfalls),
    "",
    "## Key Components",
    "",
    ...(analysis.keyComponents.length
      ? analysis.keyComponents.flatMap((component) => [
          `- ${component.name} (${component.path})`,
          `  Role: ${component.role}`,
          ...(component.whyItMatters ? [`  Why it matters: ${component.whyItMatters}`] : [])
        ])
      : ["- No key components were highlighted."]),
    "",
    "## Relationships",
    "",
    ...(analysis.relationships.length
      ? analysis.relationships.map(
          (relationship) => `- ${relationship.source} -> ${relationship.target}${relationship.label ? `: ${relationship.label}` : ""}`
        )
      : ["- No high-confidence relationships were surfaced."]),
    "",
    "## Evidence Files",
    "",
    renderList(analysis.raw?.importantFiles ?? [])
  ].join("\n");
}
