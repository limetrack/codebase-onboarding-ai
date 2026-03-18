import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import PushPinRounded from "@mui/icons-material/PushPinRounded";
import { Button, Chip, IconButton, Stack, Typography } from "@mui/material";
import type { PinnedInsight } from "@/types/pinned-insight";
import { SurfaceCard } from "@/components/shared/surface-card";

type PinnedInsightsBoardProps = {
  pins: PinnedInsight[];
  onRemove: (pinId: string) => void;
  onClear: () => void;
};

export function PinnedInsightsBoard({ pins, onRemove, onClear }: PinnedInsightsBoardProps) {
  return (
    <SurfaceCard sx={{ p: { xs: 2.5, md: 3 } }}>
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={1.5} alignItems={{ xs: "flex-start", sm: "center" }}>
          <Stack spacing={0.6}>
            <Typography variant="overline" color="primary.main">
              Pinned insights
            </Typography>
            <Typography variant="h4">Saved onboarding highlights</Typography>
            <Typography color="text.secondary">
              Collect the most important findings while reviewing the repository so you can keep a reusable shortlist.
            </Typography>
          </Stack>

          {pins.length > 0 ? (
            <Button variant="outlined" onClick={onClear}>
              Clear all
            </Button>
          ) : null}
        </Stack>

        {pins.length > 0 ? (
          <Stack spacing={1.25}>
            {pins.map((pin) => (
              <SurfaceCard key={pin.id} variant="outlined" sx={{ p: 1.75 }}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "flex-start" }}>
                  <Stack spacing={0.7}>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                      <Chip icon={<PushPinRounded />} label={pin.section} color="primary" size="small" />
                      <Typography variant="subtitle2">{pin.title}</Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {pin.detail}
                    </Typography>
                    {pin.source ? (
                      <Typography variant="caption" color="primary.main">
                        {pin.source}
                      </Typography>
                    ) : null}
                  </Stack>

                  <IconButton onClick={() => onRemove(pin.id)} size="small">
                    <DeleteOutlineRounded fontSize="small" />
                  </IconButton>
                </Stack>
              </SurfaceCard>
            ))}
          </Stack>
        ) : (
          <SurfaceCard variant="outlined" sx={{ p: 2 }}>
            <Typography color="text.secondary">
              No insights pinned yet. Use the pin actions across the workspace to collect key setup notes, module landmarks, and architecture cues.
            </Typography>
          </SurfaceCard>
        )}
      </Stack>
    </SurfaceCard>
  );
}
