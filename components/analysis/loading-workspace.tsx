import { Chip, Grid, Skeleton, Stack, Typography } from "@mui/material";
import { analysisLoadingSteps } from "@/lib/analysis/loading-steps";
import { SurfaceCard } from "@/components/shared/surface-card";

function SkeletonCard({ height = 220 }: { height?: number }) {
  return (
    <SurfaceCard sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Skeleton variant="text" width="28%" height={18} />
        <Skeleton variant="text" width="52%" height={44} />
        <Skeleton variant="text" width="86%" height={28} />
        <Skeleton variant="rounded" height={height} />
      </Stack>
    </SurfaceCard>
  );
}

export function LoadingWorkspace({ stepIndex = 0 }: { stepIndex?: number }) {
  const activeStep = analysisLoadingSteps[stepIndex] ?? analysisLoadingSteps[0];

  return (
    <Stack spacing={3}>
      <SurfaceCard sx={{ p: { xs: 2.75, md: 3.25 } }}>
        <Stack spacing={2.25}>
          <Stack spacing={0.85}>
            <Typography variant="overline" color="primary.main">
              Analysis in progress
            </Typography>
            <Typography variant="h4">{activeStep.label}</Typography>
            <Typography color="text.secondary">{activeStep.description}</Typography>
          </Stack>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {analysisLoadingSteps.map((step, index) => (
              <Chip
                key={step.label}
                label={`${index + 1}. ${step.label}`}
                color={index === stepIndex ? "primary" : "default"}
                variant={index <= stepIndex ? "filled" : "outlined"}
              />
            ))}
          </Stack>
        </Stack>
      </SurfaceCard>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <SkeletonCard height={220} />
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <SkeletonCard height={220} />
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <SkeletonCard height={320} />
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <SkeletonCard height={320} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <SkeletonCard height={300} />
        </Grid>
      </Grid>
    </Stack>
  );
}
