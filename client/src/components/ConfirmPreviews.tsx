import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { ArrowForwardRounded } from '@mui/icons-material';
import type { ProjectWithStats, Todo } from '../types/api';
import ProjectTile from './ProjectTile';
import { PriorityBadge, TypeBadge } from './TodoLabels';

/** Small drawings of the affected thing, for the top of ConfirmDialog. */

function PreviewCard({ children, width = 280 }: { children: ReactNode; width?: number }) {
  return (
    <Box
      sx={{
        width,
        maxWidth: '100%',
        px: 1.75,
        py: 1.5,
        borderRadius: 1.25,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      {children}
    </Box>
  );
}

const clampSx = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
  overflowWrap: 'anywhere',
} as const;

export function TodoPreview({ todo }: { todo: Todo }) {
  return (
    <PreviewCard>
      <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 500 }}>
        {todo.key}
      </Typography>
      <Typography sx={{ fontWeight: 600, mt: 0.25, mb: 1, ...clampSx }}>{todo.title}</Typography>
      <Stack direction="row" sx={{ gap: '10px' }}>
        <TypeBadge type={todo.type} />
        <PriorityBadge priority={todo.priority} />
      </Stack>
    </PreviewCard>
  );
}

/** Unsaved edits: the new title over the old one when the title changed. */
export function UnsavedTodoPreview({ todo, title }: { todo: Todo; title: string }) {
  const titleChanged = title.trim() !== todo.title;
  return (
    <PreviewCard>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 500 }}>
          {todo.key}
        </Typography>
        <Typography variant="caption" color="warning" sx={{ fontWeight: 600 }}>
          Not saved
        </Typography>
      </Stack>
      {titleChanged && (
        <Typography noWrap color="textSecondary" sx={{ fontSize: '0.8125rem', textDecoration: 'line-through', mt: 0.5 }}>
          {todo.title}
        </Typography>
      )}
      <Typography sx={{ fontWeight: 600, mt: 0.25, ...clampSx }}>{title.trim() || 'Untitled'}</Typography>
    </PreviewCard>
  );
}

/** The sprint goes away and its todos go back to the backlog. */
export function SprintPreview({ name, todoKeys }: { name: string; todoKeys: string[] }) {
  const shown = todoKeys.slice(0, 3);
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, minWidth: 0 }}>
      <Box
        sx={{
          width: 104,
          minHeight: 76,
          p: 1,
          border: '1.5px dashed',
          borderColor: 'custom.fieldBorder',
          borderRadius: 1.25,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <Typography color="textSecondary" sx={{ fontSize: '0.8125rem', fontWeight: 600, ...clampSx }}>
          {name}
        </Typography>
      </Box>
      {todoKeys.length > 0 && (
        <>
          <ArrowForwardRounded aria-hidden="true" sx={{ color: 'text.secondary', fontSize: 20 }} />
          <PreviewCard width={152}>
            <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, mb: 0.75 }}>Backlog</Typography>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5 }}>
              {shown.map((key) => (
                <Box
                  key={key}
                  component="span"
                  sx={{
                    px: 0.75,
                    py: '2px',
                    borderRadius: '6px',
                    bgcolor: 'custom.primarySoft',
                    color: 'primary.main',
                    fontSize: '0.6875rem',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {key}
                </Box>
              ))}
              {todoKeys.length > shown.length && (
                <Typography variant="caption" color="textSecondary">
                  +{todoKeys.length - shown.length}
                </Typography>
              )}
            </Stack>
          </PreviewCard>
        </>
      )}
    </Stack>
  );
}

export function ProjectPreview({ project, sprintCount }: { project: ProjectWithStats; sprintCount?: number }) {
  const { totalTodos } = project.stats;
  return (
    <PreviewCard width={290}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5 }}>
        <ProjectTile projectKey={project.key} />
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 600 }}>
            {project.name}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {totalTodos} {totalTodos === 1 ? 'todo' : 'todos'}
            {sprintCount !== undefined && `, ${sprintCount} ${sprintCount === 1 ? 'sprint' : 'sprints'}`}
          </Typography>
        </Box>
      </Stack>
    </PreviewCard>
  );
}
