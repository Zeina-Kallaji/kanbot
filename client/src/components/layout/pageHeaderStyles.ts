import type { Theme } from '@mui/material/styles';

/**
 * Quiet page header: page background, a hairline under it, dark title.
 * The content below stays the focus instead of a heavy colored bar.
 */
export const pageHeaderSx = (theme: Theme) => ({
  bgcolor: 'background.default',
  borderBottom: `1px solid ${theme.palette.divider}`,
  minHeight: { xs: 64, sm: 76 },
  width: '100%',
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  py: { xs: 1.5, sm: 2 },
});

export const pageHeaderContentSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: { xs: 1, sm: 2 },
};

export const pageHeaderTitleSx = {
  fontSize: { xs: '1.25rem', sm: '1.5rem' },
  fontWeight: 700,
  lineHeight: 1.3,
  letterSpacing: '-0.01em',
  color: 'text.primary',
};

export const pageHeaderIconSx = {
  fontSize: 22,
  color: 'text.secondary',
  flexShrink: 0,
};

/** Kept for callers that still spread it; buttons now use the theme look. */
export const pageHeaderButtonSx = {};
