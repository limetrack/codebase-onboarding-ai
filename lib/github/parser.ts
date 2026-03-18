import { z } from "zod";

const reservedSegments = new Set([
  "features",
  "topics",
  "orgs",
  "organizations",
  "collections",
  "marketplace",
  "events",
  "settings",
  "login",
  "search"
]);

export class InvalidGitHubUrlError extends Error {
  constructor(message = "Enter a valid public GitHub repository URL.") {
    super(message);
    this.name = "InvalidGitHubUrlError";
  }
}

export type ParsedGitHubRepo = {
  owner: string;
  repo: string;
  normalizedUrl: string;
};

export const repoUrlSchema = z.string().trim().min(1);

export function parseGitHubRepoUrl(value: string): ParsedGitHubRepo {
  const candidate = value.startsWith("http://") || value.startsWith("https://") ? value : `https://${value}`;
  let url: URL;

  try {
    url = new URL(candidate);
  } catch {
    throw new InvalidGitHubUrlError();
  }

  if (!["github.com", "www.github.com"].includes(url.hostname)) {
    throw new InvalidGitHubUrlError();
  }

  const segments = url.pathname.split("/").filter(Boolean);

  if (segments.length < 2 || reservedSegments.has(segments[0])) {
    throw new InvalidGitHubUrlError();
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/, "");

  if (!owner || !repo) {
    throw new InvalidGitHubUrlError();
  }

  return {
    owner,
    repo,
    normalizedUrl: `https://github.com/${owner}/${repo}`
  };
}
