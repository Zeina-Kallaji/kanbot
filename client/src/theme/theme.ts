import { createTheme, type PaletteMode } from "@mui/material/styles";
import type {} from "./theme-augmentation";

/**
 * Design tokens. One radius scale (fields 8, buttons and cards 10, dialogs
 * 14), two control heights (36 small, 40 medium), 14px body text, and
 * semantic colors that mean what they say (success is green, info is blue).
 */
export const RADIUS = { field: 8, control: 10, card: 10, dialog: 14 } as const;

const palettes = {
  light: {
    primary: {
      main: "#2D4E94",
      dark: "#24407C",
      light: "#5578C7",
      contrastText: "#FFFFFF",
    },
    secondary: { main: "#5578C7", light: "#E6EDFA", contrastText: "#FFFFFF" },
    success: { main: "#067647", light: "#E7F8EE", contrastText: "#FFFFFF" },
    warning: { main: "#B54708", light: "#FFF3E6", contrastText: "#FFFFFF" },
    error: { main: "#B42318", light: "#FEF0EE", contrastText: "#FFFFFF" },
    info: { main: "#2D6CC0", light: "#EAF1FD", contrastText: "#FFFFFF" },
    background: { default: "#F4F6FA", paper: "#FFFFFF" },
    text: {
      primary: "#101828",
      secondary: "#5D6B82",
      disabled: "#98A2B3",
    },
    divider: "#E1E6EE",
    action: { hover: "rgba(16,24,40,.04)", selected: "rgba(45,78,148,.08)" },
    custom: {
      primarySoft: "#E6EDFA",
      primarySoftHover: "#D9E4F8",
      surfaceSecondary: "#F7F9FC",
      todoCard: "#FFFFFF",
      todoCardBorder: "#E1E6EE",
      borderStrong: "#C9D1DE",
      fieldBorder: "#8A94A6",
      textMuted: "#6B778C",
      sectionHeader: "#EEF2F9",
      sprintSelected: "#2D4E94",
      sprintMuted: "#E6EDFA",
      focus: "#2D4E94",
      focusRing: "rgba(45,78,148,.28)",
      overdue: "#B42318",
      aiGradientFrom: "#2D4E94",
      aiGradientTo: "#6366F1",
      typeTaskBg: "#E5F5EC",
      typeTaskText: "#1E7A4C",
      typeBugBg: "#FDECEC",
      typeBugText: "#C2362F",
      typeStoryBg: "#EAF0FD",
      typeStoryText: "#2F5BB7",
      priorityUrgentBg: "#FDE8E8",
      priorityUrgentText: "#B42318",
      priorityHighBg: "#FFEFE3",
      priorityHighText: "#B5470B",
      priorityMediumBg: "#FEF6DA",
      priorityMediumText: "#8A6100",
      priorityLowBg: "#EEF1F5",
      priorityLowText: "#526075",
    },
  },
  dark: {
    primary: {
      main: "#8AA9F0",
      dark: "#6F93E6",
      light: "#B9CCF6",
      contrastText: "#0B1220",
    },
    secondary: { main: "#8FA8DC", light: "#1F2D4A", contrastText: "#0B1220" },
    success: { main: "#47CD89", light: "#11301F", contrastText: "#0B1220" },
    warning: { main: "#FDB022", light: "#3A2A12", contrastText: "#0B1220" },
    error: { main: "#F97066", light: "#3B1F22", contrastText: "#0B1220" },
    info: { main: "#8AB4F8", light: "#1B2A45", contrastText: "#0B1220" },
    background: { default: "#0D1320", paper: "#161F31" },
    text: {
      primary: "#F2F4F7",
      secondary: "#A0AABD",
      disabled: "#6F7B92",
    },
    divider: "#26324A",
    action: {
      hover: "rgba(255,255,255,.06)",
      selected: "rgba(138,169,240,.14)",
    },
    custom: {
      primarySoft: "#1F2D4A",
      primarySoftHover: "#273A5E",
      surfaceSecondary: "#1A2438",
      todoCard: "#1A2438",
      todoCardBorder: "#2B3854",
      borderStrong: "#3A4A68",
      fieldBorder: "#6577A0",
      textMuted: "#8E99AE",
      sectionHeader: "#1C2740",
      sprintSelected: "#8AA9F0",
      sprintMuted: "#1F2D4A",
      focus: "#8FB0FF",
      focusRing: "rgba(138,169,240,.4)",
      overdue: "#F97066",
      aiGradientFrom: "#8AA9F0",
      aiGradientTo: "#A5B4FC",
      typeTaskBg: "#15301F",
      typeTaskText: "#6FD49A",
      typeBugBg: "#3A1E21",
      typeBugText: "#F59A93",
      typeStoryBg: "#1E2C4A",
      typeStoryText: "#9DB8F5",
      priorityUrgentBg: "#3D1A1C",
      priorityUrgentText: "#F87171",
      priorityHighBg: "#3A2614",
      priorityHighText: "#F5A962",
      priorityMediumBg: "#352D12",
      priorityMediumText: "#E8C45A",
      priorityLowBg: "#232B3A",
      priorityLowText: "#A9B4C6",
    },
  },
} as const;

export function createAppTheme(mode: PaletteMode) {
  const palette = palettes[mode];
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,
      ...palette,
    },
    typography: {
      fontFamily:
        '"Inter", "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif',
      h1: {
        fontSize: "1.5rem",
        fontWeight: 700,
        lineHeight: 1.33,
        letterSpacing: "-0.01em",
        color: palette.text.primary,
      },
      h2: {
        fontSize: "1.125rem",
        fontWeight: 600,
        lineHeight: 1.4,
        color: palette.text.primary,
      },
      h3: {
        fontSize: "0.9375rem",
        fontWeight: 600,
        lineHeight: 1.45,
        color: palette.text.primary,
      },
      body1: {
        fontSize: "0.875rem",
        fontWeight: 400,
        lineHeight: 1.5,
        color: palette.text.primary,
      },
      body2: {
        fontSize: "0.8125rem",
        fontWeight: 400,
        lineHeight: 1.5,
        color: palette.text.secondary,
      },
      caption: { fontSize: "0.75rem", lineHeight: 1.4 },
      button: {
        fontSize: "0.875rem",
        fontWeight: 500,
        textTransform: "none",
      },
    },
    spacing: 6,
    shape: { borderRadius: RADIUS.card },
    components: {
      MuiCssBaseline: {
        styleOverrides: (theme) => ({
          ":root": {
            colorScheme: mode,
            "--ai-from": theme.palette.custom.aiGradientFrom,
            "--ai-to": theme.palette.custom.aiGradientTo,
          },
          body: {
            backgroundColor: theme.palette.background.default,
            color: theme.palette.text.primary,
          },
          "::-webkit-scrollbar-track": {
            backgroundColor: theme.palette.background.default,
          },
          "::-webkit-scrollbar-thumb": {
            backgroundColor: theme.palette.custom.borderStrong,
          },
          "::-webkit-scrollbar-thumb:hover": {
            backgroundColor: theme.palette.custom.textMuted,
          },
          "::selection": {
            backgroundColor: theme.palette.custom.primarySoftHover,
            color: theme.palette.text.primary,
          },
          "input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus":
            isDark
              ? {
                  WebkitTextFillColor: theme.palette.text.primary,
                  WebkitBoxShadow: `0 0 0 1000px ${theme.palette.background.paper} inset`,
                  caretColor: theme.palette.text.primary,
                }
              : {},
          "@media (prefers-reduced-motion: reduce)": {
            "*, *::before, *::after": {
              animationDuration: "0.01ms !important",
              transitionDuration: "0.01ms !important",
            },
          },
        }),
      },
      MuiButtonBase: {
        defaultProps: { disableRipple: false },
        styleOverrides: {
          root: ({ theme }) => ({
            "&.Mui-focusVisible": {
              outline: `2px solid ${theme.palette.custom.focus}`,
              outlineOffset: 2,
            },
          }),
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: RADIUS.control,
            minHeight: 40,
            padding: "0 16px",
            fontWeight: 500,
            lineHeight: 1.2,
            boxShadow: "none",
            whiteSpace: "nowrap",
            "&:hover": { boxShadow: "none" },
            "& .MuiButton-startIcon": { marginRight: 6 },
            "& .MuiButton-startIcon > *:nth-of-type(1)": { fontSize: 18 },
            "&.Mui-disabled": {
              color: theme.palette.text.disabled,
            },
          }),
          sizeSmall: {
            minHeight: 36,
            padding: "0 12px",
            fontSize: "0.8125rem",
          },
          sizeLarge: {
            minHeight: 44,
            padding: "0 20px",
            fontSize: "0.9375rem",
          },
          contained: ({ theme }) => ({
            "&.Mui-disabled": {
              backgroundColor: theme.palette.custom.surfaceSecondary,
              color: theme.palette.text.disabled,
            },
          }),
          // "Secondary" look: neutral surface, subtle border, colored text.
          outlined: ({ theme, ownerState }) =>
            ownerState.color === "error"
              ? {
                  borderColor: theme.palette.error.main,
                  backgroundColor: theme.palette.background.paper,
                  "&:hover": {
                    borderColor: theme.palette.error.main,
                    backgroundColor: theme.palette.error.light,
                  },
                }
              : {
                  // "Secondary" look: neutral surface, subtle border, colored text.
                  borderColor: theme.palette.custom.borderStrong,
                  backgroundColor: theme.palette.background.paper,
                  "&:hover": {
                    borderColor: theme.palette.custom.borderStrong,
                    backgroundColor: theme.palette.custom.primarySoft,
                  },
                  "&.Mui-disabled": { borderColor: theme.palette.divider },
                },
          // "Ghost": plain text in the body color (Cancel, Close...).
          text: ({ theme, ownerState }) =>
            ownerState.color === "primary"
              ? {
                  color: theme.palette.text.primary,
                  "&:hover": { backgroundColor: theme.palette.action.hover },
                }
              : {},
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: RADIUS.control,
            "@media (pointer: coarse)": { minWidth: 40, minHeight: 40 },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: "none" },
          rounded: { borderRadius: RADIUS.card },
        },
        defaultProps: { elevation: 0 },
      },
      MuiCard: {
        styleOverrides: {
          root: ({ theme }) => ({
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: RADIUS.card,
            boxShadow: isDark ? "none" : "0 1px 2px rgba(16, 24, 40, 0.05)",
            backgroundColor: theme.palette.background.paper,
          }),
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: ({ theme }) => ({
            borderRadius: RADIUS.dialog,
            border: isDark ? `1px solid ${theme.palette.divider}` : "none",
            boxShadow: isDark
              ? "0 24px 48px -12px rgba(0, 0, 0, 0.6)"
              : "0 24px 48px -12px rgba(16, 24, 40, 0.25)",
            [theme.breakpoints.down("sm")]: {
              margin: 0,
              width: "100%",
              maxWidth: "100%",
              maxHeight: "calc(100% - 24px)",
              alignSelf: "flex-end",
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
            },
            "&.MuiDialog-paperFullScreen": {
              margin: 0,
              width: "100%",
              maxWidth: "100%",
              maxHeight: "100%",
              borderRadius: 0,
            },
          }),
        },
      },
      MuiBackdrop: {
        styleOverrides: {
          root: {
            "&:not(.MuiBackdrop-invisible)": {
              backgroundColor: isDark ? "rgba(3,6,12,.7)" : "rgba(16,24,40,.45)",
            },
          },
        },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            fontSize: "1.125rem",
            fontWeight: 600,
            lineHeight: 1.4,
            padding: "20px 24px 12px",
          },
        },
      },
      MuiDialogContent: {
        styleOverrides: {
          root: { padding: "8px 24px 20px" },
        },
      },
      MuiDialogActions: {
        styleOverrides: {
          root: ({ theme }) => ({
            flexWrap: "wrap",
            gap: 8,
            padding: "14px 24px",
            borderTop: `1px solid ${theme.palette.divider}`,
            "& > :not(style) ~ :not(style)": { marginLeft: 0 },
          }),
        },
      },
      // Labels sit above the field (static, 13px), never inside it.
      MuiInputLabel: {
        defaultProps: { shrink: true },
        styleOverrides: {
          root: ({ theme }) => ({
            position: "relative",
            "&, &.MuiInputLabel-shrink": { transform: "none" },
            maxWidth: "none",
            overflow: "visible",
            whiteSpace: "normal",
            marginBottom: 6,
            fontSize: "0.8125rem",
            fontWeight: 500,
            lineHeight: "18px",
            color: theme.palette.text.primary,
            "&.Mui-focused": { color: theme.palette.text.primary },
            "&.Mui-error": { color: theme.palette.error.main },
            "&.Mui-disabled": { color: theme.palette.text.disabled },
            "& .MuiFormLabel-asterisk": { color: theme.palette.error.main },
          }),
        },
      },
      MuiFormLabel: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: "0.8125rem",
            fontWeight: 500,
            color: theme.palette.text.primary,
            "&.Mui-focused": { color: theme.palette.text.primary },
          }),
        },
      },
      MuiFormHelperText: {
        styleOverrides: {
          root: { marginLeft: 0, marginRight: 0, marginTop: 6, fontSize: "0.75rem", lineHeight: 1.35 },
        },
      },
      MuiInputBase: {
        styleOverrides: {
          root: { fontSize: "0.875rem" },
          input: ({ theme }) => ({
            "&::placeholder": { color: theme.palette.text.secondary, opacity: 0.8 },
            [theme.breakpoints.down("sm")]: { fontSize: "1rem" },
          }),
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: RADIUS.field,
            backgroundColor: theme.palette.background.paper,
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: theme.palette.text.secondary,
            },
            "&.Mui-focused": {
              boxShadow: `0 0 0 3px ${theme.palette.custom.focusRing}`,
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: theme.palette.primary.main,
              borderWidth: 1,
            },
            "&.Mui-error.Mui-focused": {
              boxShadow: `0 0 0 3px ${theme.palette.error.light}`,
            },
            "&.Mui-disabled": {
              backgroundColor: theme.palette.custom.surfaceSecondary,
            },
          }),
          input: ({ ownerState }) => ({
            padding: ownerState.size === "small" ? "8px 12px" : "10px 12px",
          }),
          multiline: { padding: "10px 12px" },
          notchedOutline: ({ theme }) => ({
            top: 0,
            borderColor: theme.palette.custom.fieldBorder,
            "& legend": { display: "none" },
          }),
        },
      },
      MuiSelect: {
        styleOverrides: {
          icon: ({ theme }) => ({ color: theme.palette.text.secondary }),
        },
      },
      MuiAutocomplete: {
        styleOverrides: {
          inputRoot: {
            "&.MuiOutlinedInput-root": { padding: "4px 8px" },
            "&.MuiOutlinedInput-root .MuiAutocomplete-input": { padding: "6px 4px" },
            "&.MuiOutlinedInput-root.MuiInputBase-sizeSmall": { padding: "2px 6px" },
          },
          paper: { borderRadius: RADIUS.card },
          tag: { margin: 2 },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: ({ theme }) => ({
            borderRadius: 12,
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: isDark
              ? "0 12px 32px -8px rgba(0,0,0,.6)"
              : "0 12px 32px -8px rgba(16,24,40,.2)",
            backgroundColor: theme.palette.background.paper,
          }),
          list: { padding: 6 },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            minHeight: 36,
            fontSize: "0.875rem",
          },
        },
      },
      MuiPopover: {
        styleOverrides: {
          paper: ({ theme }) =>
            isDark
              ? {
                  backgroundColor: theme.palette.background.paper,
                  border: `1px solid ${theme.palette.divider}`,
                }
              : {},
        },
      },
      MuiTooltip: {
        defaultProps: { arrow: false },
        styleOverrides: {
          tooltip: {
            backgroundColor: isDark ? "#E6EAF2" : "#101828",
            color: isDark ? "#101828" : "#FFFFFF",
            fontSize: "0.75rem",
            fontWeight: 500,
            lineHeight: 1.35,
            padding: "6px 10px",
            borderRadius: 8,
          },
        },
      },
      MuiDivider: {
        styleOverrides: {
          root: ({ theme }) => ({ borderColor: theme.palette.divider }),
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: ({ theme, ownerState }) => {
            const base = { borderRadius: RADIUS.card, alignItems: "center" };
            if (!isDark || ownerState.variant !== "standard") {
              return base;
            }
            const severity = ownerState.severity ?? "info";
            return {
              ...base,
              backgroundColor: theme.palette[severity].light,
              color: theme.palette.text.primary,
              "& .MuiAlert-icon": {
                color: theme.palette[severity].main,
              },
            };
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: 999,
            fontWeight: 500,
            "&.MuiChip-colorDefault.MuiChip-filled": {
              backgroundColor: theme.palette.custom.surfaceSecondary,
              color: theme.palette.text.primary,
              border: `1px solid ${theme.palette.divider}`,
            },
          }),
          sizeSmall: { height: 24, fontSize: "0.75rem" },
        },
      },
      MuiSkeleton: {
        styleOverrides: { rounded: { borderRadius: RADIUS.card } },
      },
      MuiTableCell: {
        styleOverrides: {
          root: ({ theme }) => ({ borderColor: theme.palette.divider }),
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: 999,
            backgroundColor: theme.palette.custom.primarySoft,
          }),
          bar: { borderRadius: 999 },
        },
      },
    },
  });
}
