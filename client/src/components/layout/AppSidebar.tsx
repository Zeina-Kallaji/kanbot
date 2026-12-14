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
  CalendarMonth,
  ExpandMore,
  FolderCopy,
  FolderOpen,
  Logout,
  SmartToy,
  ViewKanban,
} from '@mui/icons-material';
import { useAuth } from '../../features/auth/AuthContext';
import { useProjects } from '../../hooks/projects/useProjects';

interface NavItem {
  label: string;
  icon: ReactNode;
  /** Section after /projects/:id/, or null for an action that is not a page. */
  section: 'backlog' | 'board' | 'sprints' | null;
}

const navItems: NavItem[] = [
  { label: 'Backlog', icon: <FolderOpen />, section: 'backlog' },
  { label: 'Active Sprint', icon: <ViewKanban />, section: 'board' },
  { label: 'Sprints', icon: <CalendarMonth />, section: 'sprints' },
  { label: 'AI Assistant', icon: <SmartToy />, section: null },
];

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

      <Typography variant="caption" color="text.secondary" sx={{ px: 3, pt: 1, pb: 0.5 }}>
        PROJECT
      </Typography>

      {/* Project navigation */}
      <List component="nav" aria-label="Project" sx={{ flex: '0 0 auto', px: 2, py: 0.5 }}>
        {navItems.map((item) => {
          const selected = item.section !== null && currentSection === item.section;
          return (
            <ListItemButton
              key={item.label}
              selected={selected}
              aria-current={selected ? 'page' : undefined}
              disabled={!projectId}
              onClick={() => {
                if (item.section === null) {
                  onOpenAssistant();
                  onNavigate();
                  return;
                }
                go(`/projects/${projectId}/${item.section}`);
              }}
              sx={{
                borderRadius: 1.5,
                mb: 0.5,
                color: selected ? 'primary.main' : 'text.secondary',
                '&:hover': { bgcolor: 'action.hover' },
                ...selectedItemSx,
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: selected ? 'primary.main' : 'text.secondary' }}>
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
      </List>

      <Divider sx={{ mx: 2, my: 1.5 }} />

      {/* Projects list */}
      <Box sx={{ px: 2, flex: 1, minHeight: 0, overflowY: 'auto' }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', px: 1, mb: 0.5 }}>
          PROJECTS
        </Typography>

        <ListItemButton
          selected={location.pathname === '/projects'}
          onClick={() => go('/projects')}
          sx={{ mt: 0.5, borderRadius: 1.5, ...selectedItemSx }}
        >
          <ListItemIcon sx={{ minWidth: 32 }}>
            <FolderCopy fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="All Projects" slotProps={{ primary: { sx: { fontSize: '0.875rem' } } }} />
        </ListItemButton>

        {isError ? (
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
        ) : isLoading ? (
          <Typography variant="body2" color="text.secondary" sx={{ px: 1, py: 1 }}>
            Loading projects...
          </Typography>
        ) : projects.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ px: 1, py: 1 }}>
            No projects yet.
          </Typography>
        ) : (
          projects.map((project) => {
            const selected = project.id === projectId;
            return (
              <ListItemButton
                key={project.id}
                selected={selected}
                aria-current={selected ? 'true' : undefined}
                onClick={() => go(`/projects/${project.id}/backlog`)}
                title={project.name}
                sx={{ minWidth: 0, px: 1.5, py: 0.75, borderRadius: 1.5, ...selectedItemSx }}
              >
                <ListItemIcon sx={{ minWidth: 32, color: selected ? 'primary.main' : 'text.secondary' }}>
                  <FolderOpen fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary={project.name}
                  slotProps={{ primary: { noWrap: true, sx: { fontSize: '0.875rem' } } }}
                />
              </ListItemButton>
            );
          })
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
            p: 1.5,
            borderRadius: 1.5,
            transition: 'background-color 0.2s',
            '&:hover': { bgcolor: 'action.hover' },
            '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' },
          }}
        >
          <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: '0.875rem', fontWeight: 600 }}>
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
        slotProps={{ paper: { sx: { width: 200, mt: -1 } } }}
      >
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
