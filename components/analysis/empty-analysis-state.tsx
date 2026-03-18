import Link from "next/link";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import { Button, Chip, Stack, Typography } from "@mui/material";
import { SurfaceCard } from "@/components/shared/surface-card";

const examples = [
  "https://github.com/vercel/next.js",
  "https://github.com/shadcn-ui/ui",
  "https://github.com/t3-oss/create-t3-app"
];

export function EmptyAnalysisState() {
  return (
    <SurfaceCard sx={{ p: { xs: 3, md: 4 } }}>
      <Stack spacing={2.5}>
        <Typography variant="h3">Analyze a repository to open the onboarding workspace.</Typography>
        <Typography color="text.secondary">
          Paste a GitHub repository URL from the landing page, or use one of these examples to test the MVP. Private
          repositories are supported when you provide a GitHub token.
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {examples.map((example) => (
            <Chip key={example} label={example.replace("https://github.com/", "")} component={Link} href={`/analyze?repo=${encodeURIComponent(example)}`} clickable />
          ))}
        </Stack>
        <Button component={Link} href="/" variant="contained" endIcon={<ArrowOutwardRounded />} sx={{ alignSelf: "flex-start" }}>
          Go to landing page
        </Button>
      </Stack>
    </SurfaceCard>
  );
}
