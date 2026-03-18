import { compactText } from "@/lib/utils/text";

const GITHUB_API_BASE = "https://api.github.com";
const GITHUB_REQUEST_TIMEOUT_MS = 25000;

export class GitHubApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "GITHUB_API_ERROR") {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
    this.code = code;
  }
}

export type GitHubRepository = {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  default_branch: string;
  owner: {
    login: string;
  };
};

export type GitHubTreeEntry = {
  path: string;
  type: "blob" | "tree" | "commit";
};

type GitHubTreeResponse = {
  truncated: boolean;
  tree: GitHubTreeEntry[];
};

type GitHubContentResponse = {
  content?: string;
  encoding?: string;
};

type GitHubLanguageMap = Record<string, number>;

function getHeaders(githubToken?: string | null) {
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "codebase-onboarding-ai"
  };

  const resolvedToken = githubToken?.trim() || process.env.GITHUB_TOKEN?.trim();

  if (resolvedToken) {
    headers.Authorization = `Bearer ${resolvedToken}`;
  }

  return headers;
}

async function requestGitHub<T>(path: string, githubToken?: string | null) {
  const isTreeRequest = path.includes("/git/trees/");
  const isUsingAuth = Boolean(githubToken?.trim() || process.env.GITHUB_TOKEN?.trim());
  const response = await fetch(`${GITHUB_API_BASE}${path}`, {
    headers: getHeaders(githubToken),
    signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
    ...(isTreeRequest ? { cache: "no-store" as const } : { next: { revalidate: 3600 } })
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new GitHubApiError(
        "GitHub rejected the access token. Check that it is valid and can read this repository.",
        401,
        "GITHUB_UNAUTHORIZED"
      );
    }

    if (response.status === 404) {
      throw new GitHubApiError(
        isUsingAuth
          ? "Repository not found or the provided token cannot access it."
          : "Repository not found or access denied. If it is private, provide a GitHub token with repository read access.",
        404,
        "GITHUB_NOT_FOUND"
      );
    }

    if (response.status === 403) {
      throw new GitHubApiError(
        isUsingAuth
          ? "GitHub denied access. Check that the token has permission to read this repository."
          : "GitHub API rate limit reached. Add GITHUB_TOKEN for higher limits or provide a token for private repositories.",
        403,
        isUsingAuth ? "GITHUB_FORBIDDEN" : "GITHUB_RATE_LIMITED"
      );
    }

    throw new GitHubApiError(
      compactText(`GitHub API request failed with status ${response.status}.`, 120),
      response.status
    );
  }

  return (await response.json()) as T;
}

function decodeGitHubContent(payload: GitHubContentResponse) {
  if (!payload.content) {
    return null;
  }

  const normalized = payload.content.replace(/\n/g, "");
  return Buffer.from(normalized, payload.encoding === "base64" ? "base64" : "utf8").toString("utf8");
}

export async function fetchRepository(owner: string, repo: string, githubToken?: string | null) {
  return requestGitHub<GitHubRepository>(`/repos/${owner}/${repo}`, githubToken);
}

export async function fetchRepositoryLanguages(owner: string, repo: string, githubToken?: string | null) {
  return requestGitHub<GitHubLanguageMap>(`/repos/${owner}/${repo}/languages`, githubToken);
}

export async function fetchRepositoryTree(owner: string, repo: string, branch: string, githubToken?: string | null) {
  const response = await requestGitHub<GitHubTreeResponse>(
    `/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
    githubToken
  );

  if (response.truncated) {
    throw new GitHubApiError(
      "This repository tree is too large for the MVP GitHub API analysis path.",
      422,
      "TREE_TRUNCATED"
    );
  }

  return response.tree;
}

export async function fetchRepositoryReadme(owner: string, repo: string, githubToken?: string | null) {
  try {
    const payload = await requestGitHub<GitHubContentResponse>(`/repos/${owner}/${repo}/readme`, githubToken);
    return decodeGitHubContent(payload);
  } catch (error) {
    if (error instanceof GitHubApiError && error.status === 404) {
      return null;
    }

    throw error;
  }
}

export async function fetchRepositoryFile(owner: string, repo: string, path: string, githubToken?: string | null) {
  try {
    const payload = await requestGitHub<GitHubContentResponse>(`/repos/${owner}/${repo}/contents/${path}`, githubToken);
    return decodeGitHubContent(payload);
  } catch (error) {
    if (error instanceof GitHubApiError && error.status === 404) {
      return null;
    }

    throw error;
  }
}
