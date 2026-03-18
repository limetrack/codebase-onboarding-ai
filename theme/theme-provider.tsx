"use client";

import { createContext, useContext, useState, startTransition } from "react";
import { CssBaseline, IconButton, ThemeProvider, Tooltip } from "@mui/material";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import DarkModeRounded from "@mui/icons-material/DarkModeRounded";
import LightModeRounded from "@mui/icons-material/LightModeRounded";
import { getAppTheme } from "@/theme";

type ThemeMode = "light" | "dark";

type ThemeModeContextValue = {
  mode: ThemeMode;
  toggleMode: () => void;
};

const ThemeModeContext = createContext<ThemeModeContextValue>({
  mode: "light",
  toggleMode: () => undefined
});

export function useThemeMode() {
  return useContext(ThemeModeContext);
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");
  const theme = getAppTheme(mode);

  const toggleMode = () => {
    startTransition(() => {
      setMode((currentMode) => {
        return currentMode === "light" ? "dark" : "light";
      });
    });
  };

  return (
    <AppRouterCacheProvider>
      <ThemeModeContext.Provider value={{ mode, toggleMode }}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </ThemeModeContext.Provider>
    </AppRouterCacheProvider>
  );
}

export function ThemeModeToggle() {
  const { mode, toggleMode } = useThemeMode();

  return (
    <Tooltip title={`Switch to ${mode === "light" ? "dark" : "light"} mode`}>
      <IconButton
        aria-label="Toggle color mode"
        onClick={toggleMode}
        sx={(theme) => ({
          border: `1px solid ${theme.palette.divider}`,
          backgroundColor: theme.palette.background.paper,
          backdropFilter: "blur(12px)",
          "&:hover": {
            backgroundColor: theme.palette.background.paper
          }
        })}
      >
        {mode === "light" ? <DarkModeRounded fontSize="small" /> : <LightModeRounded fontSize="small" />}
      </IconButton>
    </Tooltip>
  );
}
