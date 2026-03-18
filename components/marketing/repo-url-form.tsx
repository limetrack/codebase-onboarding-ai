"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import GitHub from "@mui/icons-material/GitHub";
import LockRounded from "@mui/icons-material/LockRounded";
import { Alert, Box, Button, Collapse, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import { GitHubTokenField } from "@/components/shared/github-token-field";
import { setStoredGitHubToken } from "@/lib/utils/github-auth";

const githubRepoPattern = /^(https?:\/\/)?(www\.)?github\.com\/[^/\s]+\/[^/\s#?]+/i;

export function RepoUrlForm() {
  const router = useRouter();
  const [repoUrl, setRepoUrl] = useState("");
  const [githubToken, setGithubToken] = useState("");
  const [isPrivateAccessOpen, setIsPrivateAccessOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!githubRepoPattern.test(repoUrl.trim())) {
      setError("Enter a valid GitHub repository URL.");
      return;
    }

    setError(null);
    setStoredGitHubToken(githubToken);
    router.push(`/analyze?repo=${encodeURIComponent(repoUrl.trim())}`);
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <TextField
            fullWidth
            value={repoUrl}
            onChange={(event) => setRepoUrl(event.target.value)}
            placeholder="https://github.com/vercel/next.js"
            aria-label="GitHub repository URL"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <GitHub sx={{ color: "text.secondary" }} />
                  </InputAdornment>
                )
              }
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                minHeight: 58,
                fontSize: "1rem"
              }
            }}
          />
          <Button type="submit" size="large" variant="contained" endIcon={<ArrowOutwardRounded />}>
            Analyze Repository
          </Button>
        </Stack>

        <Stack spacing={1.25} alignItems="flex-start">
          <Button
            type="button"
            variant="text"
            color="inherit"
            startIcon={<LockRounded />}
            onClick={() => setIsPrivateAccessOpen((currentValue) => !currentValue)}
            sx={{ px: 0 }}
          >
            {isPrivateAccessOpen ? "Hide private repository access" : "Private repository? Add a GitHub token"}
          </Button>

          <Collapse in={isPrivateAccessOpen} sx={{ width: "100%" }}>
            <GitHubTokenField
              fullWidth
              label="GitHub token"
              placeholder="ghp_... or github_pat_..."
              value={githubToken}
              onChange={setGithubToken}
              helperText="Used only for this browser session and never added to the URL. Fine-grained token needs repository contents read access."
            />
          </Collapse>
        </Stack>

        {error ? <Alert severity="error">{error}</Alert> : null}

        <Typography variant="body2" color="text.secondary">
          Analyzes public repositories out of the box and private repositories when you provide a GitHub token with read access.
        </Typography>
      </Stack>
    </Box>
  );
}
