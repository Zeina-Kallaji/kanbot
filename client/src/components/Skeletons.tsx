import type { ReactNode } from 'react';
import { Box, Container, Paper, Skeleton, Stack } from '@mui/material';

/**
 * Loading placeholders shaped like the real content, so the page does not
 * jump when data arrives. Each one is announced once as "Loading".
 */
function LoadingRegion({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box role="status" aria-live="polite" aria-busy="true" aria-label={label}>
      {children}
    </Box>
  );
}

function RowSkeleton() {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, height: 44, px: 2 }}>
      <Skeleton variant="text" width={48} />
      <Skeleton variant="text" sx={{ flex: 1, maxWidth: 360 }} />
      <Box sx={{ flex: 1 }} />
      <Skeleton variant="rounded" width={64} height={22} sx={{ borderRadius: 999 }} />
      <Skeleton variant="rounded" width={64} height={22} sx={{ borderRadius: 999 }} />
      <Skeleton variant="circular" width={24} height={24} />
    </Stack>
  );
}

export function BacklogSkeleton() {
  return (
    <LoadingRegion label="Loading backlog">
      <Stack spacing={2}>
        <Stack direction="row" spacing={1}>
          <Skeleton variant="rounded" width={260} height={36} />
          <Skeleton variant="rounded" width={140} height={36} />
          <Skeleton variant="rounded" width={140} height={36} />
        </Stack>
        {[3, 5].map((rows) => (
          <Paper key={rows} variant="outlined" sx={{ overflow: 'hidden' }}>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, px: 2, height: 48, bgcolor: 'custom.sectionHeader' }}>
              <Skeleton variant="text" width={120} />
              <Skeleton variant="text" width={90} />
            </Stack>
            {Array.from({ length: rows }, (_, index) => (
              <RowSkeleton key={index} />
            ))}
          </Paper>
        ))}
      </Stack>
    </LoadingRegion>
  );
}

export function BoardSkeleton() {
  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 3, md: 4 } }}>
      <LoadingRegion label="Loading sprint board">
        <Stack spacing={2.5}>
          <Skeleton variant="rounded" height={112} />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
              gap: 1.5,
            }}
          >
            {[3, 2, 1, 2].map((cards, column) => (
              <Paper key={column} variant="outlined" sx={{ p: 1.5, bgcolor: 'custom.surfaceSecondary' }}>
                <Skeleton variant="text" width={100} sx={{ mb: 1.5 }} />
                <Stack spacing={1.25}>
                  {Array.from({ length: cards }, (_, index) => (
                    <Skeleton key={index} variant="rounded" height={104} />
                  ))}
                </Stack>
              </Paper>
            ))}
          </Box>
        </Stack>
      </LoadingRegion>
    </Container>
  );
}

export function ProjectsSkeleton() {
  return (
    <LoadingRegion label="Loading projects">
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
          gap: 2,
        }}
      >
        {Array.from({ length: 3 }, (_, index) => (
          <Paper key={index} variant="outlined" sx={{ p: 2.5 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2 }}>
              <Skeleton variant="rounded" width={40} height={40} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="60%" />
                <Skeleton variant="text" width="30%" />
              </Box>
            </Stack>
            <Skeleton variant="text" />
            <Skeleton variant="text" width="80%" />
          </Paper>
        ))}
      </Box>
    </LoadingRegion>
  );
}

export function SprintsSkeleton() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 2.5 } }}>
      <LoadingRegion label="Loading sprints">
        <Stack spacing={2}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
            <Skeleton variant="rounded" height={82} />
            <Skeleton variant="rounded" height={82} sx={{ display: { xs: 'none', md: 'block' } }} />
            <Skeleton variant="rounded" height={82} sx={{ display: { xs: 'none', md: 'block' } }} />
          </Box>
          <Skeleton variant="rounded" height={120} />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.55fr 1fr' }, gap: 2 }}>
            <Skeleton variant="rounded" height={380} />
            <Skeleton variant="rounded" height={380} />
          </Box>
        </Stack>
      </LoadingRegion>
    </Container>
  );
}

export function PageSkeleton() {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <LoadingRegion label="Loading page">
        <Stack spacing={2}>
          <Skeleton variant="text" width={220} height={36} />
          <Skeleton variant="rounded" height={160} />
          <Skeleton variant="rounded" height={240} />
        </Stack>
      </LoadingRegion>
    </Container>
  );
}
