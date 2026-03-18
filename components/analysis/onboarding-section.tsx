import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import { Divider, Grid, Stack, Typography } from "@mui/material";
import { selectEvidenceDigests, selectEvidencePaths } from "@/lib/analysis/evidence";
import type { RepoAnalysis } from "@/types/analysis";
import type { NewPinnedInsight } from "@/types/pinned-insight";
import { AnalysisSectionCard } from "@/components/analysis/analysis-section-card";
import { EvidenceStrip } from "@/components/analysis/evidence-strip";
import { PinInsightButton } from "@/components/analysis/pin-insight-button";

type GuideListProps = {
  title: string;
  items: string[];
  icon?: React.ReactNode;
  onPinInsight?: (insight: NewPinnedInsight) => void;
};

function GuideList({ title, items, icon, onPinInsight }: GuideListProps) {
  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1} alignItems="center">
        {icon}
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
      </Stack>
      <Stack spacing={1.25}>
        {items.length > 0 ? (
          items.map((item, index) => (
            <Stack key={item} direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
              <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                {index + 1}. {item}
              </Typography>
              <PinInsightButton insight={{ section: "Onboarding", title, detail: item }} onPin={onPinInsight} />
            </Stack>
          ))
        ) : (
          <Typography variant="body2" color="text.secondary">
            No explicit guidance was inferred for this area.
          </Typography>
        )}
      </Stack>
    </Stack>
  );
}

export function OnboardingSection({
  onboarding,
  raw,
  onPinInsight
}: Pick<RepoAnalysis, "onboarding" | "raw"> & {
  onPinInsight?: (insight: NewPinnedInsight) => void;
}) {
  const evidencePaths = selectEvidencePaths(raw, {
    candidates: [
      ...onboarding.readingOrder,
      ...onboarding.firstThingsToInspect,
      "README.md",
      "package.json",
      ".env.example",
      "docker-compose.yml",
      "compose.yaml",
      "docs/README.md",
      "CONTRIBUTING.md"
    ],
    patterns: [/^docs\//i, /^apps\/[^/]+\/package\.json$/i],
    limit: 7
  });
  const evidenceDigests = selectEvidenceDigests(raw, {
    candidates: evidencePaths,
    patterns: [/^README\.md$/i, /^package\.json$/i, /^docs\//i, /^\.env\.example$/i],
    limit: 3
  });

  return (
    <AnalysisSectionCard
      title="Onboarding Guide"
      description="A practical starting sequence for a developer opening the repository for the first time."
      explainWhy={{
        summary:
          "The onboarding sequence is built from scripts, documentation, setup/config signals, entry points, and the evidence files that best explain how a developer can run and inspect the project.",
        bullets: [
          onboarding.quickStart.length
            ? `Quick-start commands/signals: ${onboarding.quickStart.slice(0, 3).join(" • ")}`
            : "Run guidance was inferred conservatively because explicit scripts were limited.",
          onboarding.readingOrder.length
            ? `Reading path starts from: ${onboarding.readingOrder.slice(0, 3).join(", ")}`
            : "Reading order defaults to the highest-signal docs and entry points.",
          onboarding.verificationSteps.length
            ? `Verification steps detected: ${onboarding.verificationSteps.slice(0, 2).join(" ")}`
            : "Verification guidance was limited in the available repository evidence.",
          onboarding.commonPitfalls.length
            ? `Pitfalls surfaced: ${onboarding.commonPitfalls.slice(0, 2).join(" ")}`
            : "Pitfalls are only listed when the analysis sees clear setup or runtime risks."
        ]
      }}
    >
      <Stack spacing={3}>
        <GuideList title="Prerequisites" items={onboarding.prerequisites} onPinInsight={onPinInsight} />

        <Divider />

        <GuideList
          title="Quick start"
          items={onboarding.quickStart}
          icon={<PlayArrowRounded color="primary" />}
          onPinInsight={onPinInsight}
        />

        <Divider />

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <GuideList
              title="Reading order"
              items={onboarding.readingOrder}
              icon={<VisibilityRounded color="primary" />}
              onPinInsight={onPinInsight}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <GuideList
              title="Inspect first"
              items={onboarding.firstThingsToInspect}
              icon={<VisibilityRounded color="secondary" />}
              onPinInsight={onPinInsight}
            />
          </Grid>
        </Grid>

        {onboarding.setupNotes.length > 0 ? (
          <>
            <Divider />
            <GuideList title="Setup notes" items={onboarding.setupNotes} onPinInsight={onPinInsight} />
          </>
        ) : null}

        {onboarding.verificationSteps.length > 0 ? (
          <>
            <Divider />
            <GuideList title="Verification steps" items={onboarding.verificationSteps} onPinInsight={onPinInsight} />
          </>
        ) : null}

        {onboarding.commonPitfalls.length > 0 ? (
          <>
            <Divider />
            <GuideList title="Common pitfalls" items={onboarding.commonPitfalls} onPinInsight={onPinInsight} />
          </>
        ) : null}

        <EvidenceStrip
          files={evidencePaths}
          digests={evidenceDigests}
          caption="These files informed the recommended reading order, setup flow, prerequisites, and first-pass verification steps."
        />
      </Stack>
    </AnalysisSectionCard>
  );
}
