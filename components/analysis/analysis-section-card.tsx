"use client";

import { useState } from "react";
import HelpOutlineRounded from "@mui/icons-material/HelpOutlineRounded";
import { Button, Collapse, Stack, Typography } from "@mui/material";
import { SurfaceCard } from "@/components/shared/surface-card";

type ExplainWhyContent = {
  summary: string;
  bullets?: string[];
};

type AnalysisSectionCardProps = {
  title: string;
  description?: string;
  explainWhy?: ExplainWhyContent;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
};

export function AnalysisSectionCard({
  title,
  description,
  explainWhy,
  headerActions,
  children
}: AnalysisSectionCardProps) {
  const [isWhyOpen, setIsWhyOpen] = useState(false);

  return (
    <SurfaceCard sx={{ p: { xs: 2.75, md: 3.25 }, height: "100%" }}>
      <Stack spacing={2.5}>
        <Stack spacing={1.2}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "flex-start" }}>
            <Stack spacing={1}>
              <Typography variant="h4">{title}</Typography>
              {description ? (
                <Typography variant="body2" color="text.secondary">
                  {description}
                </Typography>
              ) : null}
            </Stack>

            {explainWhy || headerActions ? (
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {headerActions}
                {explainWhy ? (
                  <Button
                    size="small"
                    variant={isWhyOpen ? "contained" : "outlined"}
                    startIcon={<HelpOutlineRounded />}
                    onClick={() => setIsWhyOpen((currentValue) => !currentValue)}
                  >
                    {isWhyOpen ? "Hide rationale" : "Explain why"}
                  </Button>
                ) : null}
              </Stack>
            ) : null}
          </Stack>

          {explainWhy ? (
            <Collapse in={isWhyOpen}>
              <SurfaceCard variant="outlined" sx={{ p: 2, mt: 0.75 }}>
                <Stack spacing={1}>
                  <Typography variant="body2" color="text.secondary">
                    {explainWhy.summary}
                  </Typography>
                  {explainWhy.bullets?.length ? (
                    <Stack spacing={0.65}>
                      {explainWhy.bullets.map((bullet) => (
                        <Typography key={bullet} variant="body2" color="text.secondary">
                          • {bullet}
                        </Typography>
                      ))}
                    </Stack>
                  ) : null}
                </Stack>
              </SurfaceCard>
            </Collapse>
          ) : null}
        </Stack>
        {children}
      </Stack>
    </SurfaceCard>
  );
}
