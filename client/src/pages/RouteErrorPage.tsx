import { Box, Button, Stack, Typography } from '@mui/material';
import { ErrorOutlined, Home, Refresh } from '@mui/icons-material';
import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';

function describeError(error: unknown): { title: string; message: string; isChunkError: boolean } {
  if (isRouteErrorResponse(error)) {
    return {
      title: error.status === 404 ? 'Page not found' : `Error ${error.status}`,
      message: error.statusText || 'The page could not be loaded.',
      isChunkError: false,
    };
  }

  const message = error instanceof Error ? error.message : String(error);
  // After a new deploy, an open tab may request code files that no longer exist.
  const isChunkError =
    /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
      message
    );

  return {
    title: isChunkError ? 'A new version is available' : 'Something went wrong',
    message: isChunkError
      ? 'Kanbot was updated. Reload the page to get the latest version.'
      : 'An unexpected error stopped this page from loading. Try reloading; if it keeps happening, go back to your projects.',
    isChunkError,
  };
}

/**
 * Rendered by the router when a page throws while rendering or loading.
 * Keeps the error inside the app layout instead of a blank white screen.
 */
export default function RouteErrorPage() {
  const error = useRouteError();
  const { title, message, isChunkError } = describeError(error);

  if (import.meta.env.DEV) {
    console.error(error);
  }

  return (
    <Box
      role="alert"
      sx={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        px: 3,
        py: 6,
      }}
    >
      <Stack spacing={2} sx={{ alignItems: 'center', maxWidth: 440 }}>
        <ErrorOutlined sx={{ fontSize: 64, color: 'error.main', opacity: 0.8 }} />
        <Typography variant="h3" color="text.primary">
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {message}
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ pt: 1 }}>
          <Button
            variant="contained"
            startIcon={<Refresh />}
            onClick={() => window.location.reload()}
          >
            Reload page
          </Button>
          {!isChunkError && (
            <Button component={Link} to="/projects" variant="outlined" startIcon={<Home />}>
              Back to projects
            </Button>
          )}
        </Stack>
      </Stack>
    </Box>
  );
}
