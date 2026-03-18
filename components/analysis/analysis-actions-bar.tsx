"use client";

import { useState } from "react";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import DownloadRounded from "@mui/icons-material/DownloadRounded";
import LinkRounded from "@mui/icons-material/LinkRounded";
import { Button, Chip, Stack, Typography } from "@mui/material";
import { buildAnalysisMarkdown } from "@/lib/analysis/export";
import type { RepoAnalysis } from "@/types/analysis";
import { SurfaceCard } from "@/components/shared/surface-card";

type AnalysisActionsBarProps = {
  repoUrl: string;
  analysis: RepoAnalysis;
};

export function AnalysisActionsBar({ repoUrl, analysis }: AnalysisActionsBarProps) {
  const [feedback, setFeedback] = useState<string | null>(null);

  async function copyMarkdown() {
    await navigator.clipboard.writeText(buildAnalysisMarkdown(repoUrl, analysis));
    setFeedback("Markdown copied");
  }

  async function copyShareLink() {
    const shareUrl = `${window.location.origin}/analyze?repo=${encodeURIComponent(repoUrl)}`;
    await navigator.clipboard.writeText(shareUrl);
    setFeedback("Share link copied");
  }

  function downloadMarkdown() {
    const markdown = buildAnalysisMarkdown(repoUrl, analysis);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `${analysis.repo.owner}-${analysis.repo.name}-onboarding.md`;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
    setFeedback("Markdown downloaded");
  }

  return (
    <SurfaceCard sx={{ p: { xs: 2.25, md: 2.5 } }}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: "flex-start", md: "center" }}>
        <Stack spacing={0.5}>
          <Typography variant="overline" color="primary.main">
            Share and export
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Export this onboarding snapshot as Markdown or copy a shareable analysis link for collaborators.
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button variant="outlined" startIcon={<ContentCopyRounded />} onClick={() => void copyMarkdown()}>
            Copy snapshot
          </Button>
          <Button variant="outlined" startIcon={<DownloadRounded />} onClick={downloadMarkdown}>
            Download Markdown
          </Button>
          <Button variant="contained" startIcon={<LinkRounded />} onClick={() => void copyShareLink()}>
            Copy share link
          </Button>
          {feedback ? <Chip label={feedback} color="primary" /> : null}
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}
