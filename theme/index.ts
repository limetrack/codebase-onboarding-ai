import { alpha, createTheme, type Shadows } from "@mui/material/styles";

type ThemeMode = "light" | "dark";

const common = {
  shape: {
    borderRadius: 24
  },
  typography: {
    fontFamily: '"Manrope", sans-serif',
    h1: {
      fontFamily: '"Space Grotesk", sans-serif',
      fontSize: "clamp(3.4rem, 7vw, 6.2rem)",
      fontWeight: 700,
      letterSpacing: "-0.04em",
      lineHeight: 0.95
    },
    h2: {
      fontFamily: '"Space Grotesk", sans-serif',
      fontSize: "clamp(2.2rem, 4vw, 3.6rem)",
      fontWeight: 700,
      letterSpacing: "-0.035em",
      lineHeight: 1
    },
    h3: {
      fontFamily: '"Space Grotesk", sans-serif',
      fontSize: "1.5rem",
      fontWeight: 700,
      letterSpacing: "-0.02em"
    },
    h4: {
      fontFamily: '"Space Grotesk", sans-serif',
      fontSize: "1.125rem",
      fontWeight: 700,
      letterSpacing: "-0.01em"
    },
    subtitle1: {
      fontSize: "1.05rem",
      lineHeight: 1.7
    },
    body1: {
      lineHeight: 1.7
    },
    body2: {
      lineHeight: 1.65
    },
    button: {
      fontWeight: 700,
      letterSpacing: "-0.01em",
      textTransform: "none"
    },
    overline: {
      fontSize: "0.72rem",
      fontWeight: 700,
      letterSpacing: "0.16em",
      textTransform: "uppercase"
    }
  }
} as const;

const appShadows: Shadows = [
  "none",
  "0 2px 12px rgba(11, 17, 20, 0.04)",
  "0 6px 18px rgba(11, 17, 20, 0.05)",
  "0 10px 24px rgba(11, 17, 20, 0.05)",
  "0 12px 28px rgba(11, 17, 20, 0.06)",
  "0 14px 32px rgba(11, 17, 20, 0.06)",
  "0 16px 36px rgba(11, 17, 20, 0.06)",
  "0 18px 40px rgba(11, 17, 20, 0.06)",
  "0 20px 44px rgba(11, 17, 20, 0.07)",
  "0 22px 48px rgba(11, 17, 20, 0.07)",
  "0 24px 52px rgba(11, 17, 20, 0.07)",
  "0 26px 54px rgba(11, 17, 20, 0.07)",
  "0 28px 56px rgba(11, 17, 20, 0.07)",
  "0 30px 58px rgba(11, 17, 20, 0.08)",
  "0 32px 60px rgba(11, 17, 20, 0.08)",
  "0 34px 62px rgba(11, 17, 20, 0.08)",
  "0 36px 64px rgba(11, 17, 20, 0.08)",
  "0 38px 66px rgba(11, 17, 20, 0.08)",
  "0 40px 68px rgba(11, 17, 20, 0.08)",
  "0 42px 70px rgba(11, 17, 20, 0.08)",
  "0 44px 72px rgba(11, 17, 20, 0.08)",
  "0 46px 74px rgba(11, 17, 20, 0.08)",
  "0 48px 76px rgba(11, 17, 20, 0.08)",
  "0 52px 80px rgba(11, 17, 20, 0.08)",
  "0 60px 96px rgba(11, 17, 20, 0.08)"
];

export function getAppTheme(mode: ThemeMode) {
  const isDark = mode === "dark";

  const palette = {
    mode,
    primary: {
      main: isDark ? "#7FE3D8" : "#0F766E",
      light: isDark ? "#B7F5EE" : "#60D7CB",
      dark: isDark ? "#4DBFB2" : "#074741",
      contrastText: isDark ? "#0B1114" : "#F8FFFD"
    },
    secondary: {
      main: isDark ? "#F5C785" : "#B86A17",
      light: isDark ? "#FAD9A8" : "#EAA54F",
      dark: isDark ? "#C38D43" : "#7F4203",
      contrastText: isDark ? "#171108" : "#FFF9F2"
    },
    success: {
      main: isDark ? "#86E6A8" : "#1F8F59"
    },
    warning: {
      main: isDark ? "#FFD27A" : "#B26A00"
    },
    error: {
      main: isDark ? "#FF9D97" : "#C2544A"
    },
    background: {
      default: isDark ? "#091015" : "#F5F1E8",
      paper: isDark ? "#111C24" : "#FCFBF8"
    },
    text: {
      primary: isDark ? "#F4F7F8" : "#132028",
      secondary: isDark ? "#A7BBC6" : "#5C6A72"
    },
    divider: alpha(isDark ? "#B9D7E2" : "#143847", isDark ? 0.14 : 0.1)
  } as const;

  return createTheme({
    ...common,
    palette,
    spacing: 8,
    shadows: appShadows,
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          ":root": {
            colorScheme: mode
          },
          body: {
            minHeight: "100vh",
            background: isDark
              ? "radial-gradient(circle at top, rgba(28, 79, 87, 0.24), transparent 32%), linear-gradient(180deg, #091015 0%, #0C151B 100%)"
              : "radial-gradient(circle at top, rgba(127, 227, 216, 0.22), transparent 30%), linear-gradient(180deg, #F5F1E8 0%, #F7F4EE 100%)",
            color: palette.text.primary
          },
          "::selection": {
            background: alpha(palette.primary.main, 0.24)
          }
        }
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            boxShadow: "none"
          }
        }
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true
        },
        styleOverrides: {
          root: {
            borderRadius: 999,
            paddingInline: 18,
            minHeight: 46
          },
          containedPrimary: {
            boxShadow: `0 12px 30px ${alpha(palette.primary.main, isDark ? 0.16 : 0.22)}`
          }
        }
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            borderRadius: 28,
            border: `1px solid ${alpha(palette.divider, 0.95)}`,
            boxShadow: isDark
              ? "0 20px 60px rgba(0, 0, 0, 0.26)"
              : "0 16px 50px rgba(19, 32, 40, 0.06)"
          }
        }
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none"
          }
        }
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 999
          }
        }
      },
      MuiTextField: {
        defaultProps: {
          variant: "outlined"
        }
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 18
          }
        }
      }
    }
  });
}
