const GITHUB_TOKEN_SESSION_KEY = "codebase-onboarding-ai-github-token";

function normalizeToken(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function getStoredGitHubToken() {
  if (typeof window === "undefined") {
    return null;
  }

  return normalizeToken(window.sessionStorage.getItem(GITHUB_TOKEN_SESSION_KEY));
}

export function setStoredGitHubToken(value?: string | null) {
  if (typeof window === "undefined") {
    return;
  }

  const normalizedToken = normalizeToken(value);

  if (!normalizedToken) {
    window.sessionStorage.removeItem(GITHUB_TOKEN_SESSION_KEY);
    return;
  }

  window.sessionStorage.setItem(GITHUB_TOKEN_SESSION_KEY, normalizedToken);
}

export function clearStoredGitHubToken() {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.removeItem(GITHUB_TOKEN_SESSION_KEY);
}
