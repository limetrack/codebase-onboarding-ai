import type { RepoAnalysis } from "@/types/analysis";

type RawAnalysis = RepoAnalysis["raw"];

function normalizePath(value: string) {
  return value.toLowerCase().trim();
}

function matchesCandidate(path: string, candidates: string[]) {
  const normalizedPath = normalizePath(path);

  return candidates.some((candidate) => {
    const normalizedCandidate = normalizePath(candidate);
    return (
      normalizedPath === normalizedCandidate ||
      normalizedPath.startsWith(`${normalizedCandidate}/`) ||
      normalizedCandidate.startsWith(`${normalizedPath}/`) ||
      normalizedPath.includes(normalizedCandidate)
    );
  });
}

export function selectEvidencePaths(
  raw: RawAnalysis,
  options: {
    candidates?: string[];
    patterns?: RegExp[];
    limit?: number;
  } = {}
) {
  if (!raw?.importantFiles?.length) {
    return [];
  }

  const candidates = options.candidates ?? [];
  const patterns = options.patterns ?? [];
  const limit = options.limit ?? 6;

  return raw.importantFiles
    .filter((path) => matchesCandidate(path, candidates) || patterns.some((pattern) => pattern.test(path)))
    .slice(0, limit);
}

export function selectEvidenceDigests(
  raw: RawAnalysis,
  options: {
    candidates?: string[];
    patterns?: RegExp[];
    limit?: number;
  } = {}
) {
  if (!raw?.fileDigests?.length) {
    return [];
  }

  const candidates = options.candidates ?? [];
  const patterns = options.patterns ?? [];
  const limit = options.limit ?? 3;

  return raw.fileDigests
    .filter((digest) => matchesCandidate(digest.path, candidates) || patterns.some((pattern) => pattern.test(digest.path)))
    .slice(0, limit);
}
