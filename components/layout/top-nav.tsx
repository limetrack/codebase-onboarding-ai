"use client";

import Link from "next/link";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import AutoAwesomeRounded from "@mui/icons-material/AutoAwesomeRounded";
import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from "@mui/material";
import { ThemeModeToggle } from "@/theme/theme-provider";

type TopNavProps = {
  ctaHref?: string;
  ctaLabel?: string;
};

export function TopNav({ ctaHref = "#analyze", ctaLabel = "Analyze a repo" }: TopNavProps) {
  return (
    <AppBar
      position="sticky"
      color="transparent"
      sx={(theme) => ({
        top: 0,
        backdropFilter: "blur(18px)",
        borderBottom: `1px solid ${theme.palette.divider}`,
        backgroundColor:
          theme.palette.mode === "dark" ? "rgba(9, 16, 21, 0.72)" : "rgba(245, 241, 232, 0.78)"
      })}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: { xs: 72, md: 84 }, justifyContent: "space-between" }}>
          <Link href="/">
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={(theme) => ({
                  width: 42,
                  height: 42,
                  borderRadius: 3,
                  display: "grid",
                  placeItems: "center",
                  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                  boxShadow: `0 16px 40px ${theme.palette.action.selected}`
                })}
              >
                <AutoAwesomeRounded sx={{ color: "common.white", fontSize: 22 }} />
              </Box>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, letterSpacing: "-0.02em" }}>
                  Codebase Onboarding AI
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  GitHub onboarding workspace
                </Typography>
              </Box>
            </Stack>
          </Link>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <ThemeModeToggle />
            <Button component={Link} href={ctaHref} variant="contained" endIcon={<ArrowOutwardRounded />}>
              {ctaLabel}
            </Button>
          </Stack>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
