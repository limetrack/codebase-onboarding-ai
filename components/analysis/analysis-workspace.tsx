"use client";

import { motion } from "framer-motion";
import { Grid, Stack } from "@mui/material";
import { AnalysisActionsBar } from "@/components/analysis/analysis-actions-bar";
import { ArchitectureSection } from "@/components/analysis/architecture-section";
import { ErrorState } from "@/components/analysis/error-state";
import { KeyComponentsSection } from "@/components/analysis/key-components-section";
import { LoadingWorkspace } from "@/components/analysis/loading-workspace";
import { OnboardingSection } from "@/components/analysis/onboarding-section";
import { PinnedInsightsBoard } from "@/components/analysis/pinned-insights-board";
import { PrivateRepoAccessCard } from "@/components/analysis/private-repo-access-card";
import { OverviewSection } from "@/components/analysis/overview-section";
import { QuestionsPanel } from "@/components/analysis/questions-panel";
import { RelationshipsSection } from "@/components/analysis/relationships-section";
import { RepoHeaderCard } from "@/components/analysis/repo-header-card";
import { useRepoAnalysis } from "@/hooks/use-repo-analysis";
import { usePinnedInsights } from "@/hooks/use-pinned-insights";

const MotionDiv = motion.div;

type AnalysisWorkspaceProps = {
  repoUrl: string;
};

const authRelatedErrorCodes = new Set(["GITHUB_UNAUTHORIZED", "GITHUB_FORBIDDEN", "GITHUB_NOT_FOUND"]);

export function AnalysisWorkspace({ repoUrl }: AnalysisWorkspaceProps) {
  const { data, error, isLoading, loadingStepIndex, refetch } = useRepoAnalysis(repoUrl);
  const { pins, pinInsight, removePin, clearPins } = usePinnedInsights(repoUrl);
  const shouldExpandPrivateAccess = Boolean(error?.code && authRelatedErrorCodes.has(error.code));

  if (isLoading) {
    return (
      <Stack spacing={3.25}>
        <PrivateRepoAccessCard onApply={refetch} />
        <LoadingWorkspace stepIndex={loadingStepIndex} />
      </Stack>
    );
  }

  if (error || !data) {
    return (
      <Stack spacing={3.25}>
        <PrivateRepoAccessCard onApply={refetch} defaultExpanded={shouldExpandPrivateAccess} />
        <ErrorState
          title="Analysis unavailable"
          message={error?.message ?? "The repository could not be analyzed."}
          code={error?.code}
          onRetry={refetch}
        />
      </Stack>
    );
  }

  return (
    <Stack spacing={3.25}>
      <PrivateRepoAccessCard onApply={refetch} />
      <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <RepoHeaderCard repo={data.repo} overview={data.overview} />
      </MotionDiv>

      <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.02 }}>
        <AnalysisActionsBar repoUrl={repoUrl} analysis={data} />
      </MotionDiv>

      <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.03 }}>
        <PinnedInsightsBoard pins={pins} onRemove={removePin} onClear={clearPins} />
      </MotionDiv>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.05 }}>
            <OverviewSection overview={data.overview} raw={data.raw} onPinInsight={pinInsight} />
          </MotionDiv>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.08 }}>
            <OnboardingSection onboarding={data.onboarding} raw={data.raw} onPinInsight={pinInsight} />
          </MotionDiv>
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.12 }}>
            <ArchitectureSection architecture={data.architecture} raw={data.raw} onPinInsight={pinInsight} />
          </MotionDiv>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.16 }}>
            <RelationshipsSection relationships={data.relationships} onPinInsight={pinInsight} />
          </MotionDiv>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.2 }}>
            <KeyComponentsSection keyComponents={data.keyComponents} raw={data.raw} onPinInsight={pinInsight} />
          </MotionDiv>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.24 }}>
            <QuestionsPanel analysis={data} onPinInsight={pinInsight} />
          </MotionDiv>
        </Grid>
      </Grid>
    </Stack>
  );
}
