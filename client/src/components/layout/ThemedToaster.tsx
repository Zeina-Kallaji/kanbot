import { GlobalStyles, useMediaQuery, useTheme } from '@mui/material';
import { Toaster } from 'sonner';
import { useThemeMode } from '../../theme/useThemeMode';

/** Icon and action colors that stay readable on the inverted toast. */
const ON_DARK = { success: '#6CC495', error: '#F0887F', warning: '#E2B25B', info: '#8FB0F5', sub: '#A0AABD', action: '#B5CAF8' };
const ON_LIGHT = { success: '#067647', error: '#B42318', warning: '#B54708', info: '#2D6CC0', sub: '#475467', action: '#2D4E94' };

/** Notifications at the bottom left, beside the sidebar, in inverted colors. */
export default function ThemedToaster() {
  const { mode } = useThemeMode();
  const theme = useTheme();
  const besideSidebar = useMediaQuery(theme.breakpoints.up('md'));
  const dark = mode === 'dark';
  const colors = dark ? ON_LIGHT : ON_DARK;

  return (
    <>
    <GlobalStyles
      styles={{
        '.kanbot-toast[data-sonner-toast]': {
          background: dark ? '#ECECEE' : '#101828',
          color: dark ? '#1B1C1F' : '#F2F4F7',
          border: 0,
          borderRadius: 12,
          fontFamily: theme.typography.fontFamily,
          fontSize: 14,
          lineHeight: '20px',
          padding: '14px 44px 14px 16px',
          boxShadow: '0 16px 40px -12px rgba(16,24,40,.45)',
          '& [data-title]': { fontWeight: 500 },
          '& [data-description]': { color: colors.sub, fontSize: 13 },
          '&[data-type="success"] [data-icon]': { color: colors.success },
          '&[data-type="error"] [data-icon]': { color: colors.error },
          '&[data-type="warning"] [data-icon]': { color: colors.warning },
          '&[data-type="info"] [data-icon]': { color: colors.info },
          '& [data-button]': {
            height: 28,
            padding: '0 8px',
            borderRadius: 6,
            background: 'transparent',
            color: colors.action,
            fontSize: 13,
            fontWeight: 600,
            '&:hover': { background: dark ? 'rgba(16,24,40,.08)' : 'rgba(255,255,255,.1)' },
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
            color: colors.sub,
            '&:hover': { background: dark ? 'rgba(16,24,40,.08)' : 'rgba(255,255,255,.1)', color: 'inherit' },
            '& svg': { width: 14, height: 14 },
          },
        },
      }}
    />
    <Toaster
      position="bottom-left"
      theme={dark ? 'light' : 'dark'}
      closeButton
      offset={{ bottom: 24, left: besideSidebar ? 264 : 24 }}
      toastOptions={{
        duration: 4000,
        classNames: { toast: 'kanbot-toast' },
      }}
    />
    </>
  );
}
