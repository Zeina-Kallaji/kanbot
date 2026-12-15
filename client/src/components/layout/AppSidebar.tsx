import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  ButtonBase,
  Divider,
  FormControl,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Typography,
} from '@mui/material';
import {
  CalendarMonthOutlined,
  DarkModeOutlined,
  ExpandMore,
  FolderCopyOutlined,
  FormatListBulletedRounded,
  LightModeOutlined,
  Logout,
  ViewKanbanOutlined,
} from '@mui/icons-material';
import { useAuth } from '../../features/auth/AuthContext';
import { useProjects } from '../../hooks/projects/useProjects';
import { useThemeMode } from '../../theme/useThemeMode';
import { AiSparkleIcon } from '../AiButton';

interface NavItem {
  label: string;
  icon: ReactNode;
  /** Section after /projects/:id/. */
  section: 'backlog' | 'board' | 'sprints';
}

const navItems: NavItem[] = [
  { label: 'Backlog', icon: <FormatListBulletedRounded />, section: 'backlog' },
  { label: 'Active sprint', icon: <ViewKanbanOutlined />, section: 'board' },
  { label: 'Sprints', icon: <CalendarMonthOutlined />, section: 'sprints' },
];

const sectionLabelSx = {
  display: 'block',
  px: 1.5,
  mb: 0.5,
  fontSize: '0.6875rem',
  fontWeight: 600,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: 'text.secondary',
} as const;

const navItemSx = {
  borderRadius: 1.5,
  mb: 0.25,
  minHeight: 38,
  px: 1.5,
  color: 'text.secondary',
  '&:hover': { bgcolor: 'action.hover', color: 'text.primary' },
} as const;

const selectedItemSx = {
  '&.Mui-selected': {
    bgcolor: 'custom.primarySoft',
    color: 'primary.main',
    '& .MuiListItemIcon-root': { color: 'primary.main' },
    '&:hover': { bgcolor: 'custom.primarySoftHover' },
  },
} as const;

interface AppSidebarProps {
  projectId: string | undefined;
  /** Called after any navigation, e.g. to close the mobile drawer. */
  onNavigate: () => void;
  onOpenAssistant: () => void;
}

export default function AppSidebar({ projectId, onNavigate, onOpenAssistant }: AppSidebarProps) {
  const { user, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const navigate = useNavigate();
  const location = useLocation();
  const [accountAnchor, setAccountAnchor] = useState<HTMLElement | null>(null);
  const { data, isLoading, isError, refetch } = useProjects();
  const projects = data?.projects ?? [];
  const selectedProjectId = projects.some((project) => project.id === projectId) ? projectId : '';
  const currentSection = location.pathname.split('/')[3];

  const go = (path: string) => {
    navigate(path);
    onNavigate();
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Logo */}
      <ButtonBase
        onClick={() => go('/projects')}
        aria-label="Kanbot, go to all projects"
        sx={{
          p: 3,
          display: 'flex',
          justifyContent: 'flex-start',
          gap: 1.5,
          '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -4 },
        }}
      >
        <Box component="img" src="/kanbot-icon.svg" alt="" sx={{ width: 32, height: 32 }} />
        <Typography
          variant="h3"
          component="span"
          sx={{ fontWeight: 700, fontSize: '1.25rem', color: 'primary.main' }}
        >
          Kanbot
        </Typography>
      </ButtonBase>

      {/* Project switcher (PRJ-5) */}
      <Box sx={{ px: 2, pb: 2 }}>
        <FormControl fullWidth size="small">
          <Select
            value={selectedProjectId}
            displayEmpty
            disabled={isLoading || isError || projects.length === 0}
            inputProps={{ 'aria-label': 'Select project' }}
            onChange={(event) => {
              const selectedId = event.target.value;
              if (projects.some((project) => project.id === selectedId)) {
                go(`/projects/${selectedId}/backlog`);
              }
            }}
            renderValue={(selected) => {
              const selectedProject = projects.find((project) => project.id === selected);
              if (selectedProject) {
                return (
                  <Typography variant="body2" noWrap title={selectedProject.name}>
                    {selectedProject.name}
                  </Typography>
                );
              }
              return (
                <Typography variant="body2" noWrap color="text.secondary">
                  {isLoading
                    ? 'Loading projects...'
                    : isError
                      ? 'Projects unavailable'
                      : projects.length === 0
                        ? 'No projects yet'
                        : 'Select a project'}
                </Typography>
              );
            }}
            sx={{ '& .MuiSelect-select': { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' } }}
          >
            {projects.map((project) => (
              <MenuItem key={project.id} value={project.id} title={project.name}>
                <Typography variant="body2" noWrap sx={{ minWidth: 0 }}>
                  {project.name} ({project.key})
                </Typography>
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      <Box sx={{ px: 2, flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {projectId ? (
          <>
            <Typography component="h2" sx={sectionLabelSx}>
              Project
            </Typography>
            {/* Project navigation */}
            <List component="nav" aria-label="Project" sx={{ py: 0.5 }}>
              {navItems.map((item) => {
                const selected = currentSection === item.section;
                return (
                  <ListItemButton
                    key={item.label}
                    selected={selected}
                    aria-current={selected ? 'page' : undefined}
                    onClick={() => go(`/projects/${projectId}/${item.section}`)}
                    sx={[navItemSx, selectedItemSx]}
                  >
                    <ListItemIcon sx={{ minWidth: 34, color: selected ? 'primary.main' : 'inherit', '& svg': { fontSize: 20 } }}>
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      slotProps={{
                        primary: { sx: { fontSize: '0.875rem', fontWeight: selected ? 600 : 500 } },
                      }}
                    />
                  </ListItemButton>
                );
              })}
              {/* An action, not a page: opens the assistant drawer. */}
              <ListItemButton
                onClick={() => {
                  onOpenAssistant();
                  onNavigate();
                }}
                sx={navItemSx}
              >
                <ListItemIcon sx={{ minWidth: 34, '& svg': { fontSize: 20 } }}>
                  <AiSparkleIcon />
                </ListItemIcon>
                <ListItemText
                  primary="Ask AI assistant"
                  slotProps={{ primary: { sx: { fontSize: '0.875rem', fontWeight: 500 } } }}
                />
              </ListItemButton>
            </List>
          </>
        ) : (
          <Typography variant="body2" sx={{ px: 1.5, py: 1 }}>
            Choose a project to see its backlog, board and sprints.
          </Typography>
        )}

        <Divider sx={{ my: 1.5 }} />

        <ListItemButton
          selected={location.pathname === '/projects'}
          aria-current={location.pathname === '/projects' ? 'page' : undefined}
          onClick={() => go('/projects')}
          sx={[navItemSx, selectedItemSx]}
        >
          <ListItemIcon sx={{ minWidth: 34, color: 'inherit', '& svg': { fontSize: 20 } }}>
            <FolderCopyOutlined />
          </ListItemIcon>
          <ListItemText
            primary="All projects"
            slotProps={{ primary: { sx: { fontSize: '0.875rem', fontWeight: 500 } } }}
          />
        </ListItemButton>

        {isError && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => void refetch()}>
                Retry
              </Button>
            }
            sx={{ px: 1, py: 0, alignItems: 'center', fontSize: '0.75rem' }}
          >
            Projects could not be loaded.
          </Alert>
        )}
      </Box>

      <Divider />

      {/* Account (AUTH-4) */}
      <Box sx={{ p: 2 }}>
        <ButtonBase
          onClick={(event) => setAccountAnchor(event.currentTarget)}
          aria-label="Account menu"
          aria-haspopup="true"
          aria-expanded={accountAnchor ? 'true' : undefined}
          sx={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            textAlign: 'left',
            gap: 1.5,
            p: 1,
            borderRadius: 1.5,
            transition: 'background-color 0.2s',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <Avatar sx={{ width: 36, height: 36, bgcolor: 'custom.primaryFill', color: 'common.white', fontSize: '0.875rem', fontWeight: 600 }}>
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 500, color: 'text.primary' }}>
              {user?.name}
            </Typography>
            <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
              {user?.email}
            </Typography>
          </Box>
          <ExpandMore fontSize="small" sx={{ color: 'text.secondary' }} />
        </ButtonBase>
      </Box>

      <Menu
        anchorEl={accountAnchor}
        open={Boolean(accountAnchor)}
        onClose={() => setAccountAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { width: 216, mt: -1 } } }}
      >
        <MenuItem
          onClick={() => {
            toggleMode();
          }}
        >
          <ListItemIcon>
            {mode === 'dark' ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
          </ListItemIcon>
          <ListItemText>{mode === 'dark' ? 'Light mode' : 'Dark mode'}</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            setAccountAnchor(null);
            logout();
          }}
        >
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          <ListItemText>Log out</ListItemText>
        </MenuItem>
      </Menu>
    </Box>
  );
}
