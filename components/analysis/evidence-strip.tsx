import { Chip, Stack, Typography } from "@mui/material";
import { SurfaceCard } from "@/components/shared/surface-card";

type EvidenceDigest = {
  path: string;
  summary: string;
};

type EvidenceStripProps = {
  title?: string;
  caption?: string;
  files: string[];
  digests?: EvidenceDigest[];
};

export function EvidenceStrip({
  title = "Evidence trail",
  caption,
  files,
  digests = []
}: EvidenceStripProps) {
  if (!files.length && !digests.length) {
    return null;
  }

  return (
    <SurfaceCard variant="outlined" sx={{ p: 2.1 }}>
      <Stack spacing={1.35}>
        <Stack spacing={0.4}>
          <Typography variant="overline" color="primary.main">
            {title}
          </Typography>
          {caption ? (
            <Typography variant="body2" color="text.secondary">
              {caption}
            </Typography>
          ) : null}
        </Stack>

        {files.length > 0 ? (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {files.map((file) => (
              <Chip key={file} label={file} size="small" variant="outlined" />
            ))}
          </Stack>
        ) : null}

        {digests.length > 0 ? (
          <Stack spacing={1}>
            {digests.map((digest) => (
              <Stack key={digest.path} spacing={0.25}>
                <Typography variant="caption" color="primary.main">
                  {digest.path}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {digest.summary}
                </Typography>
              </Stack>
            ))}
          </Stack>
        ) : null}
      </Stack>
    </SurfaceCard>
  );
}
