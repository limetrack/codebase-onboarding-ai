import { Box } from "@mui/material";
import { TopNav } from "@/components/layout/top-nav";

type AppShellProps = {
  children: React.ReactNode;
  ctaHref?: string;
  ctaLabel?: string;
};

export function AppShell({ children, ctaHref, ctaLabel }: AppShellProps) {
  return (
    <Box sx={{ minHeight: "100vh" }}>
      <TopNav ctaHref={ctaHref} ctaLabel={ctaLabel} />
      {children}
    </Box>
  );
}
