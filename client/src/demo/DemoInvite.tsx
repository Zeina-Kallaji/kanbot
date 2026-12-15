import { Box, ButtonBase, CircularProgress, Typography } from '@mui/material';
import { ArrowForwardRounded } from '@mui/icons-material';
import kanbotLogoCircle from '../../../design/logo/kanbot-logo-circle.svg';

interface DemoInviteProps {
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}

/** A quiet way into the demo, under the login card: the form stays the main thing. */
export default function DemoInvite({ loading, disabled, onClick }: DemoInviteProps) {
  return (
    <ButtonBase
      onClick={onClick}
      disabled={disabled}
      aria-busy={loading}
      sx={{
        width: '100%',
        mt: 2,
        px: 2,
        py: 1.5,
        gap: 1.5,
        justifyContent: 'flex-start',
        textAlign: 'left',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '14px',
        transition: 'background-color 0.15s, border-color 0.15s',
        '& .demo-arrow': { transition: 'transform 0.15s' },
        '&:hover': { bgcolor: 'background.paper', borderColor: 'custom.borderStrong' },
        '&:hover .demo-arrow': { transform: 'translateX(3px)' },
        '@media (prefers-reduced-motion: reduce)': { '&:hover .demo-arrow': { transform: 'none' } },
      }}
    >
      <Box component="img" src={kanbotLogoCircle} alt="" sx={{ width: 36, height: 36, flexShrink: 0 }} />
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" sx={{ display: 'block', fontWeight: 600 }}>
          {loading ? 'Opening the demo…' : 'Just looking around?'}
        </Typography>
        <Typography component="span" variant="body2" sx={{ display: 'block' }}>
          Try a sample project, no account needed
        </Typography>
      </Box>
      {loading ? (
        <CircularProgress size={18} aria-hidden="true" />
      ) : (
        <ArrowForwardRounded className="demo-arrow" aria-hidden="true" sx={{ fontSize: 20, color: 'primary.main' }} />
      )}
    </ButtonBase>
  );
}
