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
      panel: "#FFFFFF",
      primaryFill: "#2D4E94",
      primaryFillHover: "#24407C",
      errorFill: "#B42318",
      errorFillHover: "#912018",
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
  // Neutral graphite surfaces: page < panels and columns < cards and dialogs.
  // Blue is kept for actions, selection and links.
  dark: {
    primary: {
      main: "#8FB0F5",
      dark: "#6C91E6",
      light: "#B5CAF8",
      contrastText: "#141517",
    },
    secondary: { main: "#A4B4DA", light: "#283149", contrastText: "#141517" },
    success: { main: "#6CC495", light: "#1F2F27", contrastText: "#141517" },
    warning: { main: "#E2B25B", light: "#352C1C", contrastText: "#141517" },
    error: { main: "#F0887F", light: "#3B2625", contrastText: "#141517" },
    info: { main: "#8FB0F5", light: "#283149", contrastText: "#141517" },
    background: { default: "#141517", paper: "#25262A" },
    text: {
      primary: "#ECECEE",
      secondary: "#A9ABB2",
      disabled: "#7F828A",
    },
    divider: "#34353A",
    action: {
      hover: "rgba(255,255,255,.05)",
      selected: "rgba(143,176,245,.14)",
    },
    custom: {
      panel: "#1B1C1F",
      primaryFill: "#4169C4",
      primaryFillHover: "#3A5FB5",
      errorFill: "#C2473D",
      errorFillHover: "#AD3E35",
      primarySoft: "#283149",
      primarySoftHover: "#303B58",
      surfaceSecondary: "#1B1C1F",
      todoCard: "#25262A",
      todoCardBorder: "#34353A",
      borderStrong: "#44464D",
      fieldBorder: "#777A83",
      textMuted: "#A9ABB2",
      sectionHeader: "#1F2023",
      sprintSelected: "#3F4E78",
      sprintMuted: "#303136",
      focus: "#8FB0F5",
      focusRing: "rgba(143,176,245,.35)",
      overdue: "#F0887F",
      aiGradientFrom: "#8FB0F5",
      aiGradientTo: "#B4B8FA",
      // One quiet background for every badge; the text and icon carry the color.
      typeTaskBg: "#303136",
      typeTaskText: "#85CBA5",
      typeBugBg: "#303136",
      typeBugText: "#F0988F",
      typeStoryBg: "#303136",
      typeStoryText: "#A4BDF3",
      priorityUrgentBg: "#303136",
      priorityUrgentText: "#F0887F",
      priorityHighBg: "#303136",
      priorityHighText: "#EBA56C",
      priorityMediumBg: "#303136",
      priorityMediumText: "#DDC070",
      priorityLowBg: "#303136",
      priorityLowText: "#A9ABB2",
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
          contained: ({ theme, ownerState }) => ({
            // In dark mode "main" is a light text color, so filled buttons
            // use the deeper fill tokens with white text.
            ...(isDark &&
              (ownerState.color === "primary" || ownerState.color === "error") && {
                backgroundColor: theme.palette.custom[`${ownerState.color}Fill`],
                color: theme.palette.common.white,
                "&:hover": {
                  boxShadow: "none",
                  backgroundColor:
                    theme.palette.custom[`${ownerState.color}FillHover`],
                },
              }),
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
              backgroundColor: isDark ? "rgba(0,0,0,.65)" : "rgba(16,24,40,.45)",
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
          // As tall as the box it sits in, so the value is centered at every font size.
          select: { lineHeight: "1.4375em" },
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
            backgroundColor: isDark ? "#ECECEE" : "#101828",
            color: isDark ? "#1B1C1F" : "#FFFFFF",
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
            "&.MuiChip-colorPrimary.MuiChip-filled": {
              backgroundColor: theme.palette.custom.primaryFill,
              color: theme.palette.common.white,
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
            backgroundColor: isDark
              ? theme.palette.divider
              : theme.palette.custom.primarySoft,
          }),
          bar: ({ theme }) => ({
            borderRadius: 999,
            ...(isDark && { backgroundColor: theme.palette.primary.dark }),
          }),
        },
      },
    },
  });
}
