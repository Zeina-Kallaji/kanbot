import { Suspense, useState } from 'react';
import { Outlet, useLocation, useParams } from 'react-router-dom';
import { Box, Drawer, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { MenuOutlined } from '@mui/icons-material';
import { useThemeMode } from '../theme/useThemeMode';
import AppSidebar from '../components/layout/AppSidebar';
import TopBar from '../components/layout/TopBar';
import ThemeToggle from '../components/ThemeToggle';
import LoadingSpinner from '../components/LoadingSpinner';
import AssistantProvider from '../features/ai/AssistantProvider';
import { useAssistantActions } from '../features/ai/AssistantContext';

const SIDEBAR_WIDTH = 240;

function MobileHeader({ onOpenNavigation }: { onOpenNavigation: () => void }) {
  const { mode } = useThemeMode();
  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        alignItems: 'center',
        height: 56,
        px: 1,
        position: 'sticky',
        top: 0,
        zIndex: (t) => t.zIndex.appBar,
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <IconButton aria-label="Open navigation" onClick={onOpenNavigation} sx={{ width: 44, height: 44 }}>
        <MenuOutlined />
      </IconButton>
      <Box
        component="img"
        src={mode === 'dark' ? '/kanbot-logo-tagline-dark.svg' : '/kanbot-logo.svg'}
        alt="Kanbot"
        sx={{ display: 'block', width: 104, maxWidth: 'calc(100vw - 80px)', height: 'auto', ml: 1 }}
      />
      <Box sx={{ flex: 1 }} />
      <ThemeToggle />
    </Box>
  );
}

function AppShell({ projectId }: { projectId: string | undefined }) {
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { openAssistant } = useAssistantActions();

  // On the board and sprints pages the mobile header sits above the page header.
  const mobileNavFirst =
    isMobile && (location.pathname.includes('/board') || location.pathname.includes('/sprints'));
  const mobileHeader = isMobile ? (
    <MobileHeader onOpenNavigation={() => setMobileSidebarOpen(true)} />
  ) : null;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', width: '100%' }}>
      <Drawer
        variant={isMobile ? 'temporary' : 'permanent'}
        open={isMobile ? mobileSidebarOpen : undefined}
        onClose={() => setMobileSidebarOpen(false)}
        sx={{
          width: SIDEBAR_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: SIDEBAR_WIDTH,
            maxWidth: '85vw',
            boxSizing: 'border-box',
            borderRight: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          },
        }}
      >
        <AppSidebar
          projectId={projectId}
          onNavigate={() => setMobileSidebarOpen(false)}
          onOpenAssistant={openAssistant}
        />
      </Drawer>

      <Box
        component="main"
        sx={{ flexGrow: 1, minWidth: 0, bgcolor: 'background.default', minHeight: '100dvh' }}
      >
        {mobileNavFirst && mobileHeader}
        <TopBar onAskAI={openAssistant} disabled={!projectId} />
        {!mobileNavFirst && mobileHeader}
        <Suspense fallback={<LoadingSpinner message="Loading..." />}>
          <Outlet />
        </Suspense>
      </Box>
    </Box>
  );
}

/** Signed-in layout: sidebar, top bar, the current page and the AI assistant. */
export default function AppLayout() {
  const { projectId } = useParams<{ projectId: string }>();
  return (
    <AssistantProvider projectId={projectId ?? ''}>
      <AppShell projectId={projectId} />
    </AssistantProvider>
  );
}
