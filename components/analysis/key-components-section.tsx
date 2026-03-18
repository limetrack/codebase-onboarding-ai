import { selectEvidenceDigests } from "@/lib/analysis/evidence";
import { Stack, Typography } from "@mui/material";
import type { RepoAnalysis } from "@/types/analysis";
import type { NewPinnedInsight } from "@/types/pinned-insight";
import { AnalysisSectionCard } from "@/components/analysis/analysis-section-card";
import { PinInsightButton } from "@/components/analysis/pin-insight-button";
import { SurfaceCard } from "@/components/shared/surface-card";

export function KeyComponentsSection({
  keyComponents,
  raw,
  onPinInsight
}: Pick<RepoAnalysis, "keyComponents" | "raw"> & {
  onPinInsight?: (insight: NewPinnedInsight) => void;
}) {
  return (
    <AnalysisSectionCard
      title="Key Components"
      description="High-signal files and directories surfaced as strong starting landmarks for understanding the codebase."
      explainWhy={{
        summary:
          "These landmarks are selected because they anchor runtime behavior, setup flow, core domain logic, or architectural boundaries. They are prioritized over exhaustive file listings.",
        bullets: [
          keyComponents.length
            ? `Highlighted landmarks: ${keyComponents.slice(0, 4).map((component) => component.name).join(", ")}`
            : "No strong component landmarks were confidently extracted.",
          "Component roles are synthesized from file paths, module grouping, digests, and supporting evidence.",
          "The list is intentionally curated to optimize first-contact understanding rather than completeness."
        ]
      }}
    >
      <Stack spacing={1.5}>
        {keyComponents.map((component) => (
          <SurfaceCard key={component.path} variant="outlined" sx={{ p: 2.25 }}>
            <Stack spacing={0.9}>
              <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
                <Typography variant="subtitle1" sx={{ fontWeight: 700, flex: 1 }}>
                  {component.name}
                </Typography>
                <PinInsightButton
                  insight={{
                    section: "Key components",
                    title: component.name,
                    detail: component.whyItMatters ?? component.role,
                    source: component.path
                  }}
                  onPin={onPinInsight}
                />
              </Stack>
              <Typography variant="caption" color="primary.main">
                {component.path}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {component.role}
              </Typography>
              {component.whyItMatters ? <Typography variant="body2">{component.whyItMatters}</Typography> : null}
              {component.signals.length > 0 ? (
                <Stack spacing={0.5}>
                  {component.signals.map((signal) => (
                    <Typography key={signal} variant="caption" color="text.secondary">
                      • {signal}
                    </Typography>
                  ))}
                </Stack>
              ) : null}
              {selectEvidenceDigests(raw, { candidates: [component.path], limit: 1 }).map((digest) => (
                <Stack key={digest.path} spacing={0.25}>
                  <Typography variant="caption" color="primary.main">
                    Analysis evidence
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {digest.summary}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </SurfaceCard>
        ))}
      </Stack>
    </AnalysisSectionCard>
  );
}
