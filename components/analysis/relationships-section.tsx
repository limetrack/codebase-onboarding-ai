import EastRounded from "@mui/icons-material/EastRounded";
import { Box, Chip, Stack, Typography } from "@mui/material";
import type { RepoAnalysis } from "@/types/analysis";
import type { NewPinnedInsight } from "@/types/pinned-insight";
import { AnalysisSectionCard } from "@/components/analysis/analysis-section-card";
import { PinInsightButton } from "@/components/analysis/pin-insight-button";
import { SurfaceCard } from "@/components/shared/surface-card";

const relationshipChipSx = {
  minWidth: 0,
  maxWidth: { xs: "100%", md: 360 },
  borderRadius: 999,
  "& .MuiChip-label": {
    display: "block",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  }
} as const;

export function RelationshipsSection({
  relationships,
  onPinInsight
}: Pick<RepoAnalysis, "relationships"> & {
  onPinInsight?: (insight: NewPinnedInsight) => void;
}) {
  return (
    <AnalysisSectionCard
      title="Dependency / Relationship View"
      description="A simplified view of how the most important modules appear to connect."
      explainWhy={{
        summary:
          "This view is a simplified interpretation of how major modules appear to connect based on structural evidence, selected files, and the synthesized architecture map. It is intentionally not a full code-level dependency graph.",
        bullets: [
          relationships.length
            ? `Relationship signals surfaced: ${relationships.length}`
            : "Relationship mapping is omitted when the repo does not expose enough structural signal.",
          "Edges are derived from architecture modules, entry points, route placement, and supporting file evidence.",
          "Use this as an onboarding map of likely interactions, not as a guaranteed import-level graph."
        ]
      }}
    >
      <Stack spacing={1.5}>
        {relationships.length > 0 ? (
          relationships.map((relationship) => (
            <SurfaceCard key={`${relationship.source}-${relationship.target}`} variant="outlined" sx={{ p: 2.25 }}>
              <Stack spacing={1.5}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={{ xs: 1, sm: 1.25 }}
                  alignItems={{ xs: "flex-start", sm: "center" }}
                  sx={{ minWidth: 0 }}
                >
                  <Chip label={relationship.source} color="primary" sx={relationshipChipSx} />
                  <Box
                    sx={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "text.secondary",
                      transform: { xs: "rotate(90deg)", sm: "none" },
                      flexShrink: 0
                    }}
                  >
                    <EastRounded />
                  </Box>
                  <Chip label={relationship.target} color="secondary" sx={relationshipChipSx} />
                  <PinInsightButton
                    insight={{
                      section: "Relationships",
                      title: `${relationship.source} → ${relationship.target}`,
                      detail: relationship.label ?? "Inferred architectural relationship"
                    }}
                    onPin={onPinInsight}
                  />
                </Stack>
                {relationship.label ? (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      lineHeight: 1.65,
                      maxWidth: "72ch",
                      wordBreak: "break-word"
                    }}
                  >
                    {relationship.label}
                  </Typography>
                ) : null}
              </Stack>
            </SurfaceCard>
          ))
        ) : (
          <Typography color="text.secondary">
            The repository structure did not expose enough signal for a confident module relationship map.
          </Typography>
        )}
      </Stack>
    </AnalysisSectionCard>
  );
}
