"use client";

import { useState } from "react";
import CheckRounded from "@mui/icons-material/CheckRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import LockRounded from "@mui/icons-material/LockRounded";
import ExpandLessRounded from "@mui/icons-material/ExpandLessRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import { Alert, Button, Collapse, Stack, Typography } from "@mui/material";
import { GitHubTokenField } from "@/components/shared/github-token-field";
import { SurfaceCard } from "@/components/shared/surface-card";
import { clearStoredGitHubToken, setStoredGitHubToken } from "@/lib/utils/github-auth";

type PrivateRepoAccessCardProps = {
  onApply: () => void;
  defaultExpanded?: boolean;
};

export function PrivateRepoAccessCard({ onApply, defaultExpanded = false }: PrivateRepoAccessCardProps) {
  const [githubToken, setGithubToken] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const handleApply = () => {
    setStoredGitHubToken(githubToken);
    setStatusMessage(githubToken.trim() ? "Session token saved. Re-running repository analysis." : "Session token cleared.");
    setIsExpanded(true);
    onApply();
  };

  const handleClear = () => {
    setGithubToken("");
    clearStoredGitHubToken();
    setStatusMessage("Session token cleared.");
    setIsExpanded(true);
    onApply();
  };

  return (
    <Stack spacing={1.5}>
      <Button
        variant="text"
        color="inherit"
        startIcon={<LockRounded />}
        endIcon={isExpanded ? <ExpandLessRounded /> : <ExpandMoreRounded />}
        onClick={() => setIsExpanded((currentValue) => !currentValue)}
        sx={{ alignSelf: "flex-start", px: 0 }}
      >
        Private repository access
      </Button>

      <Collapse in={isExpanded}>
        <SurfaceCard sx={{ p: { xs: 2.75, md: 3 } }}>
          <Stack spacing={2}>
            <Stack spacing={0.75}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Optional access for private repositories
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Public repositories work without this. Add a GitHub token only if the repository is private or if the server
                token does not have access. The token is stored only in this browser session and sent only to the analysis
                API.
              </Typography>
            </Stack>

            <GitHubTokenField
              fullWidth
              size="small"
              label="GitHub token"
              placeholder="ghp_... or github_pat_..."
              value={githubToken}
              onChange={setGithubToken}
              helperText="Use a token with repository contents read access."
            />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
              <Button variant="contained" startIcon={<CheckRounded />} onClick={handleApply}>
                Save token and retry
              </Button>
              <Button variant="outlined" startIcon={<DeleteOutlineRounded />} onClick={handleClear}>
                Clear token
              </Button>
            </Stack>

            {statusMessage ? <Alert severity="info">{statusMessage}</Alert> : null}
          </Stack>
        </SurfaceCard>
      </Collapse>
    </Stack>
  );
}
