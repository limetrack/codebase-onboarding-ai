"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import EastRounded from "@mui/icons-material/EastRounded";
import HubRounded from "@mui/icons-material/HubRounded";
import InsightsRounded from "@mui/icons-material/InsightsRounded";
import MenuBookRounded from "@mui/icons-material/MenuBookRounded";
import { Box, Button, Chip, Container, Grid, Stack, Typography } from "@mui/material";
import { RepoUrlForm } from "@/components/marketing/repo-url-form";
import { SurfaceCard } from "@/components/shared/surface-card";

const previewItems = [
  {
    label: "Project Overview",
    value: "Purpose, stack, runtime targets, package workflow"
  },
  {
    label: "Architecture",
    value: "Entry files, modules, configs, testing and infra"
  },
  {
    label: "Onboarding Guide",
    value: "Prerequisites, scripts, reading order, pitfalls"
  }
];

export function HeroSection() {
  return (
    <Box
      id="analyze"
      sx={{
        position: "relative",
        overflow: "hidden",
        pt: { xs: 6, md: 7 },
        pb: { xs: 7, md: 8 }
      }}
    >
      <Box
        sx={(theme) => ({
          position: "absolute",
          inset: 0,
          background:
            theme.palette.mode === "dark"
              ? "radial-gradient(circle at 20% 20%, rgba(127, 227, 216, 0.14), transparent 28%), radial-gradient(circle at 85% 25%, rgba(245, 199, 133, 0.12), transparent 22%)"
              : "radial-gradient(circle at 18% 18%, rgba(15, 118, 110, 0.14), transparent 24%), radial-gradient(circle at 86% 22%, rgba(184, 106, 23, 0.12), transparent 20%)"
        })}
      />

      <Container maxWidth={false} sx={{ position: "relative", maxWidth: 1420, px: { xs: 3, sm: 4, md: 5 } }}>
        <Grid container spacing={{ xs: 5, md: 6 }} alignItems="center">
          <Grid size={{ xs: 12, md: 6.9 }}>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
            >
              <Stack spacing={{ xs: 3, md: 3.25 }} sx={{ pr: { md: 2 } }}>
                <Chip label="Deep codebase onboarding for GitHub repositories" color="primary" sx={{ alignSelf: "flex-start" }} />
                <Typography
                  variant="h1"
                  sx={{
                    maxWidth: { xs: "100%", md: 780 },
                    fontSize: { xs: "clamp(3.2rem, 14vw, 4.7rem)", md: "clamp(4.4rem, 6vw, 5.8rem)" },
                    lineHeight: { xs: 0.96, md: 0.92 },
                    textWrap: "balance"
                  }}
                >
                  Make an unfamiliar repository feel understandable in minutes.
                </Typography>
                <Typography variant="subtitle1" color="text.secondary" maxWidth={680}>
                  Codebase Onboarding AI turns a GitHub URL into a detailed onboarding workspace with project purpose,
                  architecture signals, key files, scripts, dependencies, setup notes, and a clear path for understanding the
                  codebase without reading it blindly.
                </Typography>
                <RepoUrlForm />
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                  <Button component={Link} href="#features" variant="text" endIcon={<EastRounded />}>
                    Explore the experience
                  </Button>
                  <Typography variant="body2" color="text.secondary" sx={{ alignSelf: "center" }}>
                    Works for public repos by default and private repos when you provide a GitHub token.
                  </Typography>
                </Stack>
              </Stack>
            </motion.div>
          </Grid>

          <Grid size={{ xs: 12, md: 5.1 }}>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: "easeOut" }}
            >
              <SurfaceCard sx={{ p: { xs: 3, md: 3.5 }, position: "relative" }}>
                <Box
                  sx={(theme) => ({
                    position: "absolute",
                    top: 18,
                    right: 18,
                    width: 160,
                    height: 160,
                    borderRadius: "50%",
                    filter: "blur(40px)",
                    background: `radial-gradient(circle, ${theme.palette.primary.light}, transparent 65%)`,
                    opacity: 0.3
                  })}
                />

                <Stack spacing={{ xs: 2.5, md: 2.75 }}>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                    <Chip icon={<HubRounded />} label="Architecture map" variant="outlined" />
                    <Chip icon={<MenuBookRounded />} label="Reading order" variant="outlined" />
                    <Chip icon={<InsightsRounded />} label="Module insights" variant="outlined" />
                  </Stack>

                  <Typography variant="h3">Onboarding snapshot</Typography>

                  <Stack spacing={2}>
                    {previewItems.map((item) => (
                      <SurfaceCard key={item.label} variant="outlined" sx={{ p: 2.25 }}>
                        <Stack spacing={0.75}>
                          <Typography variant="subtitle2" color="text.secondary">
                            {item.label}
                          </Typography>
                          <Typography variant="body1" sx={{ fontWeight: 700 }}>
                            {item.value}
                          </Typography>
                        </Stack>
                      </SurfaceCard>
                    ))}
                  </Stack>

                  <Box
                    sx={(theme) => ({
                      borderRadius: 4,
                      p: 2.5,
                      border: `1px solid ${theme.palette.divider}`,
                      background:
                        theme.palette.mode === "dark"
                          ? "linear-gradient(135deg, rgba(127, 227, 216, 0.12), rgba(245, 199, 133, 0.08))"
                          : "linear-gradient(135deg, rgba(15, 118, 110, 0.08), rgba(184, 106, 23, 0.08))"
                    })}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Start at <strong>README</strong> and <strong>package.json</strong>, then move through entry files,
                      configs, modules, tests, and deployment signals. The workspace assembles that sequence automatically.
                    </Typography>
                  </Box>
                </Stack>
              </SurfaceCard>
            </motion.div>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
