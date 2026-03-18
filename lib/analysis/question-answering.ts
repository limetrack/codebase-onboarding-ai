import type { RepoAnalysis } from "@/types/analysis";

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9/._ -]+/g, " ").replace(/\s+/g, " ").trim();
}

function firstNonEmpty(values: Array<string | undefined>) {
  return values.map((value) => value?.trim()).find(Boolean) ?? "";
}

function findComponentMatch(question: string, analysis: RepoAnalysis) {
  const normalizedQuestion = normalize(question);
  const candidates = [
    ...analysis.keyComponents.map((component) => ({
      type: "component" as const,
      title: component.name,
      path: component.path,
      summary: component.role,
      details: firstNonEmpty([component.whyItMatters, component.signals[0]])
    })),
    ...analysis.architecture.modules.map((module) => ({
      type: "module" as const,
      title: module.name,
      path: module.paths[0] ?? module.name,
      summary: module.description,
      details: firstNonEmpty([module.evidence[0]])
    }))
  ];

  return candidates.find((candidate) => {
    const haystacks = [candidate.title, candidate.path, candidate.summary].map(normalize);
    return haystacks.some((haystack) => haystack && normalizedQuestion.includes(haystack));
  });
}

export function answerQuestionHeuristically(question: string, analysis: RepoAnalysis) {
  const normalized = normalize(question);
  const componentMatch = findComponentMatch(question, analysis);

  if (componentMatch && /(what|why|where|does|do|used|purpose|role|module|component|file|path)/.test(normalized)) {
    const extra = componentMatch.details ? ` ${componentMatch.details}` : "";
    return `${componentMatch.title} lives at ${componentMatch.path} and is used for ${componentMatch.summary}.${extra}`.trim();
  }

  if (/(start|begin|first|read|learn|onboard)/.test(normalized)) {
    const readingOrder = analysis.onboarding.readingOrder.slice(0, 4).join(", ");
    const firstInspect = analysis.onboarding.firstThingsToInspect[0];
    const insight = analysis.overview.coreInsights[0];
    return `Start with ${readingOrder || "the README and the main entry points"}. ${
      firstInspect ? `Inspect ${firstInspect} first.` : ""
    } ${insight ?? ""}`.trim();
  }

  if (/(run|setup|install|dev|start up|start|boot|launch|script)/.test(normalized)) {
    const commands = analysis.onboarding.quickStart.join(" • ");
    const prerequisites = analysis.onboarding.prerequisites.slice(0, 2).join(" ");
    const notes = analysis.onboarding.setupNotes.slice(0, 2).join(" ");
    return commands
      ? `Use ${commands}.${prerequisites ? ` Prerequisites: ${prerequisites}.` : ""}${notes ? ` ${notes}` : ""}`.trim()
      : "The analyzer did not find explicit run scripts for this repository.";
  }

  if (/(module|architecture|structure|component|organi[sz]ed|flow)/.test(normalized)) {
    const moduleNames = analysis.architecture.modules.map((module) => module.name).join(", ");
    const runtime = analysis.architecture.runtimeModel.slice(0, 3).join(" ");
    return `${analysis.architecture.summary} Main modules: ${moduleNames || "not clearly separated"}. ${
      runtime ? `Runtime model: ${runtime}` : ""
    }`.trim();
  }

  if (/(stack|tech|framework|dependencies|library|libraries)/.test(normalized)) {
    return analysis.overview.stack.length > 0
      ? `The likely stack includes ${analysis.overview.stack.join(", ")}. ${analysis.overview.dependencyHighlights
          .slice(0, 4)
          .join(" ")}`
      : "The stack could not be confidently inferred from the available repository signals.";
  }

  if (/(test|quality|lint|typecheck|verify|ci)/.test(normalized)) {
    const testing = analysis.architecture.testingAndQuality.slice(0, 4).join(" ");
    const verification = analysis.onboarding.verificationSteps.slice(0, 3).join(" ");
    return `${testing || "Testing and quality signals are limited in the current analysis."} ${
      verification ? `Verification steps: ${verification}` : ""
    }`.trim();
  }

  if (/(config|environment|env|variable|deployment|database|infra)/.test(normalized)) {
    const configs = analysis.architecture.configFiles.slice(0, 5).join(", ");
    const infra = analysis.architecture.dataAndInfra.slice(0, 3).join(" ");
    const notes = analysis.onboarding.setupNotes.slice(0, 2).join(" ");
    return `${configs ? `Relevant config files include ${configs}.` : ""} ${infra} ${notes}`.trim();
  }

  return `${analysis.overview.summary} ${analysis.overview.coreInsights[0] ?? ""} Try asking about setup, architecture, tests, config, or a specific module/file from the analysis.`.trim();
}
