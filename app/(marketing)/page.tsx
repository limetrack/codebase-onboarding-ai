import { Box, Container, Divider, Grid, Stack, Typography } from "@mui/material";
import { AppShell } from "@/components/layout/app-shell";
import { FeatureGrid } from "@/components/marketing/feature-grid";
import { HeroSection } from "@/components/marketing/hero-section";
import { SurfaceCard } from "@/components/shared/surface-card";

const stats = [
  { label: "Input", value: "GitHub URL" },
  { label: "Output", value: "Detailed onboarding workspace" },
  { label: "Access", value: "Public by default + optional private" }
];

export default function LandingPage() {
  return (
    <AppShell ctaHref="#analyze" ctaLabel="Analyze a repo">
      <Box component="main">
        <HeroSection />
        <FeatureGrid />

        <Box sx={{ py: { xs: 4, md: 10 } }}>
          <Container maxWidth="lg">
            <SurfaceCard sx={{ p: { xs: 3, md: 4 }, overflow: "hidden" }}>
              <Grid container spacing={4}>
                <Grid size={{ xs: 12, md: 5 }}>
                  <Stack spacing={2}>
                    <Typography variant="overline" color="primary.main">
                      How it works
                    </Typography>
                    <Typography variant="h3">From repo URL to a developer-ready onboarding brief.</Typography>
                    <Typography color="text.secondary">
                      The backend uses GitHub APIs to gather repository evidence, then runs an OpenAI-first analysis pass that
                      selects additional files, synthesizes architecture and onboarding guidance, and falls back to deterministic
                      heuristics only when the model path is unavailable.
                    </Typography>
                  </Stack>
                </Grid>
                <Grid size={{ xs: 12, md: 7 }}>
                  <Stack spacing={2.5}>
                    {[
                      "Validate and parse the GitHub repository URL.",
                      "Fetch repository metadata, languages, README, tree structure, manifests, config files, selected docs, tests, and source entry points.",
                      "Use OpenAI to choose the most informative files for deeper inspection, then synthesize architecture, setup flow, runtime model, and learning sequence.",
                      "Render a polished workspace optimized for detailed first-contact understanding, not just a short summary."
                    ].map((item, index) => (
                      <Box key={item}>
                        <Typography variant="subtitle2" color="primary.main" sx={{ mb: 0.75 }}>
                          0{index + 1}
                        </Typography>
                      <Typography>{item}</Typography>
                        {index < 3 ? <Divider sx={{ mt: 2.5 }} /> : null}
                      </Box>
                    ))}
                  </Stack>
                </Grid>
              </Grid>
            </SurfaceCard>
          </Container>
        </Box>

        <Box sx={{ py: { xs: 6, md: 8 } }}>
          <Container maxWidth="lg">
            <Grid container spacing={2.5}>
              {stats.map((stat) => (
                <Grid key={stat.label} size={{ xs: 12, sm: 4 }}>
                  <SurfaceCard sx={{ p: 3 }}>
                    <Stack spacing={0.75}>
                      <Typography variant="caption" color="text.secondary">
                        {stat.label}
                      </Typography>
                      <Typography variant="h4">{stat.value}</Typography>
                    </Stack>
                  </SurfaceCard>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>
      </Box>
    </AppShell>
  );
}
