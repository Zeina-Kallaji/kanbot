import { Box, ButtonBase, Tooltip } from '@mui/material';
import DarkModeRounded from '@mui/icons-material/DarkModeRounded';
import LightModeRounded from '@mui/icons-material/LightModeRounded';
import { useThemeMode } from '../theme/useThemeMode';

const KNOB_TRAVEL = 24;
/** Slight overshoot, so the knob settles instead of stopping dead. */
const EASE = 'cubic-bezier(.34, 1.35, .64, 1)';

const iconSx = (visible: boolean, hiddenRotation: number) => ({
  position: 'absolute',
  fontSize: 15,
  opacity: visible ? 1 : 0,
  transform: visible ? 'none' : `rotate(${hiddenRotation}deg) scale(.4)`,
  transition: `opacity 200ms ease, transform 360ms ${EASE}`,
});

/**
 * Light/dark switch: the knob slides across while the sun turns into a moon.
 * Reduced motion is handled globally in theme.ts (MuiCssBaseline).
 */
export default function ThemeToggle() {
  const { mode, toggleMode } = useThemeMode();
  const isDark = mode === 'dark';

  return (
    <Tooltip title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
      <ButtonBase
        role="switch"
        aria-label="Dark mode"
        aria-checked={isDark}
        disableRipple
        onClick={toggleMode}
        sx={{
          // Taller than the track, so it stays easy to tap.
          height: 40,
          px: '4px',
          flexShrink: 0,
          borderRadius: 999,
          '&:hover .ThemeToggle-track': { borderColor: 'text.secondary' },
          '&:active .ThemeToggle-knob': { width: 24 },
          '&:active .ThemeToggle-knob[data-dark]': { ml: '-4px' },
        }}
      >
        <Box
          component="span"
          className="ThemeToggle-track"
          sx={{
            display: 'flex',
            alignItems: 'center',
            width: 50,
            height: 26,
            p: '2px',
            boxSizing: 'border-box',
            borderRadius: 999,
            border: '1px solid',
            borderColor: 'custom.borderStrong',
            bgcolor: isDark ? 'custom.primarySoft' : 'custom.surfaceSecondary',
            transition: 'background-color 300ms ease, border-color 200ms ease',
          }}
        >
          <Box
            component="span"
            className="ThemeToggle-knob"
            data-dark={isDark || undefined}
            sx={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 20,
              height: 20,
              borderRadius: 999,
              bgcolor: isDark ? 'primary.main' : 'warning.main',
              color: isDark ? 'primary.contrastText' : 'common.white',
              transform: `translateX(${isDark ? KNOB_TRAVEL : 0}px)`,
              transition: `transform 360ms ${EASE}, width 160ms ease, margin 160ms ease, background-color 300ms ease`,
            }}
          >
            <LightModeRounded aria-hidden="true" sx={iconSx(!isDark, 90)} />
            <DarkModeRounded aria-hidden="true" sx={iconSx(isDark, -90)} />
          </Box>
        </Box>
      </ButtonBase>
    </Tooltip>
  );
}

/** For pages without the app sidebar (login, register, not found). */
export function FloatingThemeToggle() {
  return (
    <Box
      sx={(theme) => ({
        position: 'fixed',
        top: 12,
        right: 16,
        zIndex: theme.zIndex.appBar,
      })}
    >
      <ThemeToggle />
    </Box>
  );
}
