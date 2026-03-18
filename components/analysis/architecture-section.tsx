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
            <PinInsightButton insight={{ section: "Architecture", title, detail: item }} onPin={onPinInsight} />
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

export function ArchitectureSection({
  architecture,
  raw,
  onPinInsight
}: Pick<RepoAnalysis, "architecture" | "raw"> & {
  onPinInsight?: (insight: NewPinnedInsight) => void;
}) {
  const modulePaths = architecture.modules.flatMap((module) => module.paths);
  const evidencePaths = selectEvidencePaths(raw, {
    candidates: [...architecture.entryPoints, ...modulePaths, ...architecture.configFiles],
    patterns: [/^(src\/app|app|src\/pages|pages)\//i, /^src\/.*(components|features|lib|services|hooks)\//i],
    limit: 8
  });
  const evidenceDigests = selectEvidenceDigests(raw, {
    candidates: [...architecture.entryPoints, ...modulePaths],
    patterns: [/route\.(ts|tsx|js|jsx)$/i, /(server|main|index)\.(ts|tsx|js|jsx)$/i],
    limit: 3
  });

  return (
    <AnalysisSectionCard
      title="Architecture Overview"
      description="Likely entry points and the main responsibilities visible from the repository layout."
      explainWhy={{
        summary:
          "Architecture is inferred from detected entry points, module paths, runtime/config signals, and the evidence-backed file set read during analysis. This is an informed structural map, not a full import graph.",
        bullets: [
          architecture.entryPoints.length
            ? `Detected entry points: ${architecture.entryPoints.slice(0, 4).join(", ")}`
            : "No conventional entry point was confidently detected.",
          architecture.modules.length
            ? `Module boundaries surfaced: ${architecture.modules.slice(0, 4).map((module) => module.name).join(", ")}`
            : "Module segmentation fell back to generic repository structure.",
          architecture.configFiles.length
            ? `Config signals used: ${architecture.configFiles.slice(0, 4).join(", ")}`
            : "Configuration signals were limited in the current repository view.",
          architecture.runtimeModel.length
            ? `Runtime cues: ${architecture.runtimeModel.slice(0, 2).join(" ")}`
            : "Runtime model is based on the strongest path and config conventions."
        ]
      }}
    >
      <Stack spacing={2.5}>
        <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
          <Typography sx={{ flex: 1 }}>{architecture.summary}</Typography>
          <PinInsightButton
            insight={{ section: "Architecture", title: "Summary", detail: architecture.summary }}
            onPin={onPinInsight}
          />
        </Stack>

        <Stack spacing={1}>
          <Typography variant="subtitle2" color="text.secondary">
            Entry points
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {architecture.entryPoints.length > 0 ? (
              architecture.entryPoints.map((entryPoint) => <Chip key={entryPoint} label={entryPoint} variant="outlined" />)
            ) : (
              <Typography variant="body2" color="text.secondary">
                No conventional entry point was confidently detected.
              </Typography>
            )}
          </Stack>
        </Stack>

        <Divider />

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 6 }}>
            <BulletList title="Runtime model" items={architecture.runtimeModel} onPinInsight={onPinInsight} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <BulletList title="Project conventions" items={architecture.conventions} onPinInsight={onPinInsight} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <BulletList title="Configuration files" items={architecture.configFiles} onPinInsight={onPinInsight} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <BulletList title="Testing and quality" items={architecture.testingAndQuality} onPinInsight={onPinInsight} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <BulletList title="Data and infrastructure" items={architecture.dataAndInfra} onPinInsight={onPinInsight} />
          </Grid>
        </Grid>

        <Divider />

        <Stack spacing={1.5}>
          {architecture.modules.map((module) => (
            <SurfaceCard key={module.name} variant="outlined" sx={{ p: 2.25 }}>
              <Stack spacing={1.4}>
                <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1}>
                  <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start" sx={{ width: "100%" }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, flex: 1 }}>
                      {module.name}
                    </Typography>
                    <PinInsightButton
                      insight={{
                        section: "Architecture",
                        title: module.name,
                        detail: module.description,
                        source: module.paths.join(", ")
                      }}
                      onPin={onPinInsight}
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {module.fileCount ? `${module.fileCount} files` : module.paths.join(", ")}
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {module.description}
                </Typography>
                <Typography variant="caption" color="primary.main">
                  {module.paths.join(", ")}
                </Typography>
                {module.evidence.length > 0 ? (
                  <Stack spacing={0.65}>
                    <Typography variant="caption" color="text.secondary">
                      Evidence
                    </Typography>
                    {module.evidence.map((item) => (
                      <Typography key={item} variant="body2" color="text.secondary">
                        • {item}
                      </Typography>
                    ))}
                  </Stack>
                ) : null}
              </Stack>
            </SurfaceCard>
          ))}
        </Stack>

        <EvidenceStrip
          files={evidencePaths}
          digests={evidenceDigests}
          caption="These files contributed to entry-point detection, module segmentation, and the architecture summary."
        />
      </Stack>
    </AnalysisSectionCard>
  );
}
