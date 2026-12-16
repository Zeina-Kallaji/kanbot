import { Box, ButtonBase, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { PointsBadge, PriorityBadge, TypeBadge } from '../../../components/TodoLabels';
import { BOARD_COLUMNS, STATUS_COLORS } from '../../../lib/labels';
import type { SprintBoardResponse, Todo } from '../../../types/api';

interface SprintTodoGroupsProps {
  /** Undefined while loading. */
  columns: SprintBoardResponse['columns'] | undefined;
  onOpen: (todo: Todo) => void;
}

function TodoRow({ todo, onOpen }: { todo: Todo; onOpen: () => void }) {
  return (
    <ButtonBase
      onClick={onOpen}
      sx={{
        width: '100%',
        minHeight: 42,
        px: 2,
        py: 0.75,
        display: 'grid',
        gridTemplateColumns: { xs: '52px minmax(0, 1fr)', sm: '52px minmax(0, 1fr) auto' },
        columnGap: 1.25,
        rowGap: 0.5,
        alignItems: 'center',
        textAlign: 'left',
        '&:hover': { bgcolor: 'action.hover' },
        '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'custom.focus', outlineOffset: -2 },
      }}
    >
      <Typography component="span" variant="caption" color="textSecondary" sx={{ fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
        {todo.key}
      </Typography>
      <Typography component="span" sx={{ fontWeight: 500, lineHeight: 1.4, overflowWrap: 'anywhere' }}>
        {todo.title}
      </Typography>
      <Stack
        component="span"
        direction="row"
        sx={{
          gridColumn: { xs: '2', sm: 'auto' },
          alignItems: 'center',
          gap: '10px',
          // Same widths on every row, so the badges line up in columns.
          '& > :nth-of-type(1)': { minWidth: { sm: 76 } },
          '& > :nth-of-type(2)': { minWidth: { sm: 90 } },
        }}
      >
        <TypeBadge type={todo.type} />
        <PriorityBadge priority={todo.priority} />
        <PointsBadge points={todo.storyPoints} />
      </Stack>
    </ButtonBase>
  );
}

/** The sprint's todos, one line each, grouped by status. */
export default function SprintTodoGroups({ columns, onOpen }: SprintTodoGroupsProps) {
  const groups = columns ? BOARD_COLUMNS.filter(({ status }) => columns[status].length > 0) : [];
  const total = groups.reduce((sum, { status }) => sum + (columns?.[status].length ?? 0), 0);

  return (
    <Paper variant="outlined" component="section" aria-labelledby="sprint-todos" sx={{ overflow: 'hidden' }}>
      <Typography
        id="sprint-todos"
        component="h3"
        sx={{ px: 2, py: 1.5, fontSize: '0.9375rem', fontWeight: 600, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        Todos{' '}
        {columns && (
          <Box component="span" sx={{ fontSize: '0.8125rem', fontWeight: 500, color: 'text.secondary' }}>
            {total}
          </Box>
        )}
      </Typography>
      {!columns && (
        <Stack role="status" aria-label="Loading todos" sx={{ p: 2, gap: 1 }}>
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} variant="rounded" height={34} />
          ))}
        </Stack>
      )}
      {columns && total === 0 && (
        <Typography color="textSecondary" sx={{ px: 2, py: 4, textAlign: 'center' }}>
          No todos in this sprint.
        </Typography>
      )}
      {groups.map(({ status, label }, index) => (
        <Box
          key={status}
          component="section"
          aria-label={label}
          sx={{ py: 1, borderTop: index ? '1px solid' : 0, borderColor: 'divider' }}
        >
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1, px: 2, py: 0.5 }}>
            <Box aria-hidden="true" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: STATUS_COLORS[status] }} />
            <Typography component="h4" sx={{ fontSize: '0.8125rem', fontWeight: 600 }}>
              {label}
            </Typography>
            <Typography variant="body2">{columns?.[status].length}</Typography>
          </Stack>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {columns?.[status].map((todo) => (
              <li key={todo.id}>
                <TodoRow todo={todo} onOpen={() => onOpen(todo)} />
              </li>
            ))}
          </Box>
        </Box>
      ))}
    </Paper>
  );
}
