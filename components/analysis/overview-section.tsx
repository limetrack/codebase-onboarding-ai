import { Chip, Divider, Grid, Stack, Typography } from "@mui/material";
import { selectEvidenceDigests, selectEvidencePaths } from "@/lib/analysis/evidence";
import type { RepoAnalysis } from "@/types/analysis";
import type { NewPinnedInsight } from "@/types/pinned-insight";
import { AnalysisSectionCard } from "@/components/analysis/analysis-section-card";
import { EvidenceStrip } from "@/components/analysis/evidence-strip";
import { PinInsightButton } from "@/components/analysis/pin-insight-button";
import { SurfaceCard } from "@/components/shared/surface-card";

function BulletList({
  title,
  items,
  onPinInsight
}: {
  title: string;
  items: string[];
  onPinInsight?: (insight: NewPinnedInsight) => void;
}) {
  return (
    <Stack spacing={1.1}>
      <Typography variant="subtitle2" color="text.secondary">
        {title}
      </Typography>
      {items.length > 0 ? (
        items.map((item) => (
          <Stack key={item} direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
            <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
              • {item}
            </Typography>
            <PinInsightButton insight={{ section: "Overview", title, detail: item }} onPin={onPinInsight} />
          </Stack>
        ))
      ) : (
        <Typography variant="body2" color="text.secondary">
          No strong signal detected.
        </Typography>
      )}
    </Stack>
  );
}

export function OverviewSection({
  overview,
  raw,
  onPinInsight
}: Pick<RepoAnalysis, "overview" | "raw"> & {
  onPinInsight?: (insight: NewPinnedInsight) => void;
}) {
  const evidencePaths = selectEvidencePaths(raw, {
    candidates: [
      "README.md",
      "package.json",
      "pnpm-workspace.yaml",
      "turbo.json",
      "next.config.ts",
      "next.config.js",
      "vite.config.ts",
      "vite.config.js",
      "tsconfig.json",
      ".env.example",
      "docs/README.md",
      "docs/architecture.md"
    ],
    patterns: [/^apps\/[^/]+\/package\.json$/i, /^packages\/[^/]+\/package\.json$/i],
    limit: 7
  });
  const evidenceDigests = selectEvidenceDigests(raw, {
    candidates: evidencePaths,
    patterns: [/^README\.md$/i, /^package\.json$/i, /^docs\//i],
    limit: 3
  });

  return (
    <AnalysisSectionCard
      title="Project Overview"
      description="A structured summary of what this repository likely does and the stack it appears to use."
      explainWhy={{
        summary:
          "This summary is synthesized from the README, manifests, config files, selected docs, detected stack signals, and the supporting file digests surfaced by the analysis pipeline.",
        bullets: [
          overview.projectType ? `Project type inference: ${overview.projectType}` : "Project type is inferred from repository structure and runtime signals.",
          overview.packageManager ? `Package workflow detected: ${overview.packageManager}` : "Package manager falls back to the strongest manifest/lockfile signal.",
          overview.workspaceLayout
            ? `Workspace layout signal: ${overview.workspaceLayout}`
            : "Workspace layout is derived from the top-level repo structure and package placement.",
          overview.stack.length ? `Detected stack signals: ${overview.stack.slice(0, 5).join(", ")}` : "Stack inference is based on manifests, configs, and README content."
        ]
      }}
    >
      <Stack spacing={2.25}>
        <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
          <Typography sx={{ flex: 1 }}>{overview.summary}</Typography>
          <PinInsightButton
            insight={{ section: "Overview", title: "Summary", detail: overview.summary }}
            onPin={onPinInsight}
          />
        </Stack>
        <Stack spacing={0.75}>
          <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
            <Typography variant="subtitle2" color="text.secondary">
              Probable purpose
            </Typography>
            <PinInsightButton
              insight={{ section: "Overview", title: "Probable purpose", detail: overview.probablePurpose }}
              onPin={onPinInsight}
            />
          </Stack>
          <Typography>{overview.probablePurpose}</Typography>
        </Stack>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {overview.stack.map((item) => (
            <Chip key={item} label={item} color="primary" variant="outlined" />
          ))}
        </Stack>

        <Grid container spacing={1.5}>
          {overview.projectType ? (
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <SurfaceCard variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={0.5}>
                  <Typography variant="caption" color="text.secondary">
                    Project type
                  </Typography>
                  <Typography variant="body2">{overview.projectType}</Typography>
                </Stack>
              </SurfaceCard>
            </Grid>
          ) : null}
          {overview.packageManager ? (
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <SurfaceCard variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={0.5}>
                  <Typography variant="caption" color="text.secondary">
                    Package manager
                  </Typography>
                  <Typography variant="body2">{overview.packageManager}</Typography>
                </Stack>
              </SurfaceCard>
            </Grid>
          ) : null}
          {overview.workspaceLayout ? (
            <Grid size={{ xs: 12, md: 4 }}>
              <SurfaceCard variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={0.5}>
                  <Typography variant="caption" color="text.secondary">
                    Workspace layout
                  </Typography>
                  <Typography variant="body2">{overview.workspaceLayout}</Typography>
                </Stack>
              </SurfaceCard>
            </Grid>
          ) : null}
        </Grid>

        <Divider />

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 6 }}>
            <BulletList title="Core insights" items={overview.coreInsights} onPinInsight={onPinInsight} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <BulletList title="Runtime targets" items={overview.runtimeTargets} onPinInsight={onPinInsight} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <BulletList title="Dependency highlights" items={overview.dependencyHighlights} onPinInsight={onPinInsight} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <BulletList title="Script highlights" items={overview.scriptHighlights} onPinInsight={onPinInsight} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <BulletList title="Documentation signals" items={overview.documentationSignals} onPinInsight={onPinInsight} />
          </Grid>
        </Grid>

        <EvidenceStrip
          files={evidencePaths}
          digests={evidenceDigests}
          caption="These files and digests were part of the supporting evidence behind the high-level summary, stack, and project-purpose inference."
        />
      </Stack>
    </AnalysisSectionCard>
  );
}
