import { GlobalStyles, useTheme } from '@mui/material';
import { Toaster } from 'sonner';
import { useThemeMode } from '../../theme/useThemeMode';

const TYPES = ['success', 'error', 'warning', 'info'] as const;

/**
 * Notifications at the bottom right, on a surface that follows the theme:
 * white in light mode, raised graphite in dark mode. Only the icon is colored.
 */
export default function ThemedToaster() {
  const { mode } = useThemeMode();
  const { palette, typography, breakpoints } = useTheme();
  const dark = mode === 'dark';

  return (
    <>
      <GlobalStyles
        styles={{
          // The doubled attribute outranks sonner's own per-theme colors.
          '.kanbot-toast[data-sonner-toast][data-styled]': {
            background: dark ? '#303136' : palette.background.paper,
            color: palette.text.primary,
            border: `1px solid ${palette.custom.borderStrong}`,
            borderRadius: 12,
            fontFamily: typography.fontFamily,
            fontSize: 14,
            lineHeight: '20px',
            gap: 12,
            padding: '14px 48px 14px 14px',
            boxShadow: dark ? '0 12px 32px -8px rgba(0,0,0,.6)' : '0 12px 32px -8px rgba(16,24,40,.22)',
            '& [data-title]': { fontWeight: 600 },
            '& [data-description]': { color: palette.text.secondary, fontSize: 13 },
            '& [data-icon]': {
              width: 32,
              height: 32,
              margin: 0,
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              // sonner packs the icon to the start of its box.
              placeContent: 'center',
              borderRadius: 8,
            },
            '& [data-icon] > *': { margin: 0 },
            ...Object.fromEntries(
              TYPES.map((type) => [
                `&[data-type="${type}"] [data-icon]`,
                { color: palette[type].main, background: palette[type].light },
              ]),
            ),
            '& [data-button]': {
              height: 28,
              padding: '0 8px',
              borderRadius: 6,
              background: 'transparent',
              color: palette.primary.main,
              fontSize: 13,
              fontWeight: 600,
              '&:hover': { background: palette.custom.primarySoft },
            },
            // Close button inside the toast, at the right edge.
            '& [data-close-button]': {
              left: 'auto',
              right: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 28,
              height: 28,
              border: 0,
              borderRadius: 6,
              background: 'transparent',
              color: palette.text.secondary,
              '&:hover': { background: palette.action.hover, color: palette.text.primary },
              '& svg': { width: 14, height: 14 },
            },
          },
          // Keep the assistant's message box free while its panel is open.
          [breakpoints.up('md')]: {
            'body:has([aria-label="Kanbot Assistant"]) [data-sonner-toaster][data-x-position="right"]': {
              right: 456,
            },
          },
        }}
      />
      <Toaster
        position="bottom-right"
        theme={mode}
        closeButton
        offset={24}
        toastOptions={{
          duration: 4000,
          classNames: { toast: 'kanbot-toast' },
        }}
      />
    </>
  );
}
