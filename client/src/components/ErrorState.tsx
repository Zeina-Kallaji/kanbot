import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { CloudOffOutlined, RefreshRounded } from '@mui/icons-material';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  /** Offers a way out when retrying may not help. */
  showProjectsLink?: boolean;
}

/** A page or section that could not load: what happened and what to do next. */
export default function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
  showProjectsLink = false,
}: ErrorStateProps) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: { xs: 4, sm: 8 }, px: 2 }}>
      <Paper
        variant="outlined"
        role="alert"
        sx={{ width: '100%', maxWidth: 520, p: { xs: 3, sm: 4 }, textAlign: 'center' }}
      >
        <Box
          aria-hidden="true"
          sx={{
            width: 44,
            height: 44,
            mx: 'auto',
            mb: 1.5,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'custom.sectionHeader',
            color: 'text.secondary',
          }}
        >
          <CloudOffOutlined fontSize="small" />
        </Box>
        <Typography component="h2" sx={{ fontSize: '1rem', fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, overflowWrap: 'anywhere' }}>
          {message}
        </Typography>
        {(onRetry || showProjectsLink) && (
          <Stack direction="row" sx={{ justifyContent: 'center', flexWrap: 'wrap', gap: 1.25, mt: 2.5 }}>
            {showProjectsLink && (
              <Button variant="outlined" color="inherit" component={RouterLink} to="/projects">
                Go to projects
              </Button>
            )}
            {onRetry && (
              <Button variant="contained" startIcon={<RefreshRounded />} onClick={onRetry}>
                {retryLabel}
              </Button>
            )}
          </Stack>
        )}
      </Paper>
    </Box>
  );
}
