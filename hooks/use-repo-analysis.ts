"use client";

import { useEffect, useState } from "react";
import { analysisLoadingSteps } from "@/lib/analysis/loading-steps";
import { AnalyzeRepoResponseSchema, type RepoAnalysis } from "@/lib/analysis/schema";
import { getStoredGitHubToken } from "@/lib/utils/github-auth";

type AnalysisError = {
  message: string;
  code?: string;
};

type AnalysisState = {
  data: RepoAnalysis | null;
  error: AnalysisError | null;
  isLoading: boolean;
};

export function useRepoAnalysis(repoUrl: string) {
  const [state, setState] = useState<AnalysisState>({
    data: null,
    error: null,
    isLoading: true
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const run = async () => {
      setLoadingStepIndex(0);
      setState((currentState) => ({
        ...currentState,
        error: null,
        isLoading: true
      }));

      try {
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            repo: repoUrl,
            githubToken: getStoredGitHubToken() ?? undefined
          }),
          signal: controller.signal
        });
        const payload = await response.json();

        if (!response.ok) {
          setState({
            data: null,
            error: {
              message: payload.error ?? "The repository could not be analyzed.",
              code: payload.code
            },
            isLoading: false
          });
          return;
        }

        const parsed = AnalyzeRepoResponseSchema.parse(payload);

        setState({
          data: parsed.data,
          error: null,
          isLoading: false
        });
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          data: null,
          error: {
            message: error instanceof Error ? error.message : "The repository could not be analyzed."
          },
          isLoading: false
        });
      }
    };

    void run();

    return () => controller.abort();
  }, [repoUrl, refreshKey]);

  useEffect(() => {
    if (!state.isLoading) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setLoadingStepIndex((currentValue) => Math.min(currentValue + 1, analysisLoadingSteps.length - 1));
    }, 1500);

    return () => window.clearInterval(intervalId);
  }, [state.isLoading, repoUrl, refreshKey]);

  return {
    ...state,
    loadingStepIndex,
    refetch: () => setRefreshKey((currentValue) => currentValue + 1)
  };
}
