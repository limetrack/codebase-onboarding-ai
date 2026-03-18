import Link from "next/link";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import ForkRightRounded from "@mui/icons-material/ForkRightRounded";
import GitHub from "@mui/icons-material/GitHub";
import StarRounded from "@mui/icons-material/StarRounded";
import { Box, Button, Chip, Divider, Stack, Typography } from "@mui/material";
import type { RepoAnalysis } from "@/types/analysis";
import { SurfaceCard } from "@/components/shared/surface-card";

function formatNumber(value?: number) {
  if (typeof value !== "number") {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    notation: value >= 1000 ? "compact" : "standard",
    maximumFractionDigits: 1
  }).format(value);
}

export function RepoHeaderCard({ repo, overview }: Pick<RepoAnalysis, "repo" | "overview">) {
  return (
    <SurfaceCard
      sx={(theme) => ({
        p: { xs: 3, md: 4 },
        background:
          theme.palette.mode === "dark"
            ? "linear-gradient(135deg, rgba(127, 227, 216, 0.12), rgba(17, 28, 36, 0.94) 44%)"
            : "linear-gradient(135deg, rgba(15, 118, 110, 0.08), rgba(252, 251, 248, 0.94) 42%)"
      })}
    >
      <Stack spacing={3}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          spacing={2}
          alignItems={{ xs: "flex-start", md: "center" }}
        >
          <Stack spacing={1.25}>
            <Typography variant="overline" color="primary.main">
              Repository analysis
            </Typography>
            <Typography variant="h2">{repo.owner + "/" + repo.name}</Typography>
            <Typography variant="subtitle1" color="text.secondary" maxWidth={760}>
              {repo.description ?? overview.probablePurpose}
            </Typography>
          </Stack>

          <Button component={Link} href={repo.url} target="_blank" rel="noreferrer" variant="contained" endIcon={<ArrowOutwardRounded />}>
            Open on GitHub
          </Button>
        </Stack>

        <Divider />

        <Stack direction={{ xs: "column", md: "row" }} spacing={2} justifyContent="space-between">
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {repo.primaryLanguage ? <Chip label={repo.primaryLanguage} color="primary" /> : null}
            {overview.projectType ? <Chip label={overview.projectType} variant="outlined" /> : null}
            {overview.packageManager ? <Chip label={`${overview.packageManager} workflow`} variant="outlined" /> : null}
            {repo.languages.slice(0, 5).map((language) => (
              <Chip key={language} label={language} variant="outlined" />
            ))}
          </Stack>

          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            {formatNumber(repo.stars) ? (
              <Chip icon={<StarRounded />} label={`${formatNumber(repo.stars)} stars`} variant="outlined" />
            ) : null}
            {formatNumber(repo.forks) ? (
              <Chip icon={<ForkRightRounded />} label={`${formatNumber(repo.forks)} forks`} variant="outlined" />
            ) : null}
            <Chip icon={<GitHub />} label="Public GitHub source" variant="outlined" />
          </Stack>
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}
