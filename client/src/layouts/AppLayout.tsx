import { Suspense, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useParams } from 'react-router-dom';
import { Box, Drawer, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { MenuOutlined } from '@mui/icons-material';
import { useThemeMode } from '../theme/useThemeMode';
import AppSidebar from '../components/layout/AppSidebar';
import TopBar from '../components/layout/TopBar';
import ThemeToggle from '../components/ThemeToggle';
import { PageSkeleton } from '../components/Skeletons';
import AssistantProvider from '../features/ai/AssistantProvider';
import { useAssistantActions } from '../features/ai/AssistantContext';
import DemoBanner from '../demo/DemoBanner';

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
        bgcolor: 'custom.panel',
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
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // After a route change, move focus to the page so screen readers start there.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // Switching between sprints keeps focus on the sprint strip.
    if ((location.state as { keepFocus?: boolean } | null)?.keepFocus) return;
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname, location.state]);

  // On the board and sprints pages the mobile header sits above the page header.
  const mobileNavFirst =
    isMobile && (location.pathname.includes('/board') || location.pathname.includes('/sprints'));
  const mobileHeader = isMobile ? (
    <MobileHeader onOpenNavigation={() => setMobileSidebarOpen(true)} />
  ) : null;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', width: '100%' }}>
      <Box
        component="a"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
        sx={{
          position: 'fixed',
          top: 8,
          left: 8,
          zIndex: (t) => t.zIndex.tooltip + 1,
          px: 2,
          py: 1,
          borderRadius: 1.5,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          fontWeight: 600,
          fontSize: '0.875rem',
          textDecoration: 'none',
          transform: 'translateY(-200%)',
          '&:focus': { transform: 'none' },
        }}
      >
        Skip to content
      </Box>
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
            bgcolor: 'custom.panel',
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
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        sx={{ flexGrow: 1, minWidth: 0, bgcolor: 'background.default', minHeight: '100dvh', outline: 'none' }}
      >
        <DemoBanner />
        {mobileNavFirst && mobileHeader}
        <TopBar onAskAI={openAssistant} disabled={!projectId} />
        {!mobileNavFirst && mobileHeader}
        <Suspense fallback={<PageSkeleton />}>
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
