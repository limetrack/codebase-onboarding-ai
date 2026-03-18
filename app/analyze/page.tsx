import { Box, Container, Stack, Typography } from "@mui/material";
import { AnalysisWorkspace } from "@/components/analysis/analysis-workspace";
import { EmptyAnalysisState } from "@/components/analysis/empty-analysis-state";
import { AppShell } from "@/components/layout/app-shell";

type AnalyzePageProps = {
  searchParams: Promise<{
    repo?: string | string[];
  }>;
};

export default async function AnalyzePage({ searchParams }: AnalyzePageProps) {
  const params = await searchParams;
  const repoParam = Array.isArray(params.repo) ? params.repo[0] : params.repo;

  return (
    <AppShell ctaHref="/" ctaLabel="Back to home">
      <Box component="main" sx={{ py: { xs: 5, md: 7 } }}>
        <Container maxWidth="lg">
          <Stack spacing={4}>
            <Stack spacing={1.25}>
              <Typography variant="overline" color="primary.main">
                Analysis workspace
              </Typography>
              <Typography variant="h2">Repository onboarding dashboard</Typography>
              <Typography variant="subtitle1" color="text.secondary" maxWidth={760}>
                The workspace translates repository structure into a practical onboarding path with architecture cues, key
                components, and setup guidance.
              </Typography>
            </Stack>

            {repoParam ? <AnalysisWorkspace repoUrl={repoParam} /> : <EmptyAnalysisState />}
          </Stack>
        </Container>
      </Box>
    </AppShell>
  );
}
