"use client";

import RefreshRounded from "@mui/icons-material/RefreshRounded";
import { Button, Stack, Typography } from "@mui/material";
import { SurfaceCard } from "@/components/shared/surface-card";

type ErrorStateProps = {
  title: string;
  message: string;
  code?: string;
  onRetry?: () => void;
};

export function ErrorState({ title, message, code, onRetry }: ErrorStateProps) {
  return (
    <SurfaceCard sx={{ p: { xs: 3, md: 4 } }}>
      <Stack spacing={2}>
        <Typography variant="h3">{title}</Typography>
        <Typography color="text.secondary">{message}</Typography>
        {code ? (
          <Typography variant="caption" color="text.secondary">
            Error code: {code}
          </Typography>
        ) : null}
        {onRetry ? (
          <Button onClick={onRetry} variant="contained" startIcon={<RefreshRounded />} sx={{ alignSelf: "flex-start" }}>
            Retry analysis
          </Button>
        ) : null}
      </Stack>
    </SurfaceCard>
  );
}
