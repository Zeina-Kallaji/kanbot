import { useId, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  Divider,
  IconButton,
  LinearProgress,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import {
  CalendarTodayOutlined,
  DeleteOutlineRounded,
  EditOutlined,
  MoreHoriz,
  OpenInNewOutlined,
} from '@mui/icons-material';
import { format, parseISO } from 'date-fns';
import ConfirmDialog from '../../../components/ConfirmDialog';
import { ProjectPreview } from '../../../components/ConfirmPreviews';
import ProjectTile from '../../../components/ProjectTile';
import { useDeleteProject } from '../../../hooks/projects/useDeleteProject';
import { useSprints } from '../../../hooks/sprints/useSprints';
import { formatSprintRemaining } from '../../../lib/sprintFormat';
import { toast } from '../../../lib/toast';
import type { ProjectWithStats } from '../../../types/api';
import { ProjectFormDialog } from './ProjectFormDialog';

/** Active sprint name, time left and progress. */
function ActiveSprint({ projectId, sprintId, name }: { projectId: string; sprintId: string; name: string }) {
  const sprint = useSprints(projectId).data?.sprints.find((item) => item.id === sprintId);
  const remaining = sprint ? formatSprintRemaining(sprint.endDate) : null;
  const overdue = Boolean(remaining?.includes('overdue'));
  const { donePoints = 0, totalPoints = 0, doneTodos = 0, totalTodos = 0 } = sprint?.stats ?? {};
  const percent = totalPoints
    ? Math.round((donePoints / totalPoints) * 100)
    : totalTodos
      ? Math.round((doneTodos / totalTodos) * 100)
      : 0;
  return (
    <>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minHeight: 22 }}>
        <Typography noWrap sx={{ fontSize: '0.8125rem', fontWeight: 600, flex: 1, minWidth: 0 }}>
          {name}
        </Typography>
        {remaining && (
          <Typography
            sx={{
              fontSize: '0.8125rem',
              fontWeight: overdue ? 500 : 400,
              color: overdue ? 'custom.overdue' : 'text.secondary',
              whiteSpace: 'nowrap',
            }}
          >
            {remaining}
          </Typography>
        )}
      </Stack>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1.25, minHeight: 18 }}>
        <LinearProgress
          variant="determinate"
          value={percent}
          aria-label={`${name} progress`}
          sx={{ flex: 1, height: 6 }}
        />
        <Typography variant="caption" color="textSecondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {percent}%
        </Typography>
      </Stack>
    </>
  );
}

/** The whole card opens the project; the menu button sits above that link. */
export default function ProjectCard({ project }: { project: ProjectWithStats }) {
  const navigate = useNavigate();
  const menuId = useId();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deleteMutation = useDeleteProject();
  const sprintCount = useSprints(project.id, deleteOpen).data?.sprints.length;

  const { activeSprint, backlogCount } = project.stats;
  const backlogPath = `/projects/${project.id}/backlog`;

  const menuAction = (action: () => void) => () => {
    setAnchorEl(null);
    action();
  };

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(project.id);
      setDeleteOpen(false);
      toast.success(`${project.name} deleted.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete project.');
    }
  }

  return (
    <>
      <Card
        component="article"
        variant="outlined"
        sx={{
          position: 'relative',
          p: 2.25,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          transition: 'border-color 0.15s, box-shadow 0.15s',
          '&:hover': { borderColor: 'custom.borderStrong', boxShadow: '0 4px 12px -4px rgba(16,24,40,.12)' },
          '&:has(a:focus-visible)': { outline: '2px solid', outlineColor: 'custom.focus', outlineOffset: 2 },
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5 }}>
          <ProjectTile projectKey={project.key} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="h2" noWrap title={project.name} sx={{ fontSize: '0.9375rem', fontWeight: 600 }}>
              <Box
                component={RouterLink}
                to={backlogPath}
                sx={{
                  color: 'inherit',
                  textDecoration: 'none',
                  outline: 'none',
                  '&::after': { content: '""', position: 'absolute', inset: 0 },
                }}
              >
                {project.name}
              </Box>
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Created {format(parseISO(project.createdAt), 'MMM d, yyyy')}
            </Typography>
          </Box>
          <IconButton
            size="small"
            aria-label={`Options for ${project.name}`}
            aria-haspopup="true"
            aria-controls={anchorEl ? menuId : undefined}
            aria-expanded={anchorEl ? 'true' : undefined}
            onClick={(event) => setAnchorEl(event.currentTarget)}
            sx={{ zIndex: 1, alignSelf: 'flex-start', mr: -0.75, color: 'text.secondary' }}
          >
            <MoreHoriz fontSize="small" />
          </IconButton>
        </Stack>

        <Typography
          color="textSecondary"
          sx={{
            lineHeight: 1.5,
            minHeight: '3em',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            overflowWrap: 'anywhere',
          }}
        >
          {project.description || 'No description yet.'}
        </Typography>

        <Divider />

        <Stack sx={{ gap: 0.75 }}>
          {activeSprint ? (
            <ActiveSprint projectId={project.id} sprintId={activeSprint.id} name={activeSprint.name} />
          ) : (
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minHeight: 46, color: 'text.secondary' }}>
              <CalendarTodayOutlined aria-hidden="true" sx={{ fontSize: 16 }} />
              <Typography color="textSecondary" sx={{ fontSize: '0.8125rem' }}>No active sprint</Typography>
            </Stack>
          )}
          <Typography variant="caption" color="textSecondary">
            {backlogCount === 0
              ? 'Backlog is empty'
              : `${backlogCount} ${backlogCount === 1 ? 'todo' : 'todos'} in backlog`}
          </Typography>
        </Stack>
      </Card>

      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 200 } } }}
      >
        <MenuItem onClick={menuAction(() => navigate(backlogPath))}>
          <ListItemIcon>
            <OpenInNewOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Open backlog</ListItemText>
        </MenuItem>
        <MenuItem onClick={menuAction(() => setEditOpen(true))}>
          <ListItemIcon>
            <EditOutlined fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit project</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={menuAction(() => setDeleteOpen(true))} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutlineRounded fontSize="small" />
          </ListItemIcon>
          <ListItemText slotProps={{ primary: { color: 'inherit' } }}>Delete project…</ListItemText>
        </MenuItem>
      </Menu>

      <ProjectFormDialog open={editOpen} project={project} onClose={() => setEditOpen(false)} />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this project?"
        description="Everything in it is deleted too. You can't undo this."
        preview={<ProjectPreview project={project} sprintCount={sprintCount} />}
        confirmPhrase={project.key}
        confirmText="Delete project"
        loading={deleteMutation.isPending}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
