import { useId, useState } from "react";
import {
  Box,
  Button,
  Collapse,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  KeyboardArrowDownOutlined,
  KeyboardArrowRightOutlined,
  DeleteOutlineRounded,
  EditOutlined,
  MoreHoriz,
} from "@mui/icons-material";
import type { Sprint, Todo } from "../../../types/api";
import { formatPoints, SPRINT_STATUS_LABELS } from "../../../lib/labels";
import type { SectionDrag } from "../useBacklogDnd";
import BacklogList from "./BacklogList";
import DropSection from "./DropSection";

interface SprintSectionProps {
  sprint: Sprint;
  todos: Todo[];
  activeSprintExists: boolean;
  isDraggable: boolean;
  sprints: Sprint[];
  onTodoClick: (todo: Todo) => void;
  onMove: (todo: Todo, sprintId: string | null) => void;
  onReorder: (todo: Todo, position: number) => void;
  onDelete: (todo: Todo) => void;
  onEdit: (sprint: Sprint) => void;
  onDeleteSprint: (sprint: Sprint) => void;
  onStart: (sprint: Sprint) => void;
  drag: SectionDrag;
  landedId: string | null;
  reduceMotion: boolean;
}

function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    ...(year !== new Date().getFullYear() ? { year: "numeric" } : {}),
  }).format(new Date(year, month - 1, day));
}

function sprintDateRange(sprint: Sprint): string | null {
  if (!sprint.startDate && !sprint.endDate) return null;
  if (sprint.startDate && sprint.endDate) {
    return `${formatDate(sprint.startDate)} – ${formatDate(sprint.endDate)}`;
  }
  if (sprint.startDate) return `Starts ${formatDate(sprint.startDate)}`;
  return sprint.endDate ? `Ends ${formatDate(sprint.endDate)}` : null;
}

export default function SprintSection({
  sprint,
  todos,
  activeSprintExists,
  isDraggable,
  sprints,
  onTodoClick,
  onMove,
  onReorder,
  onDelete,
  onEdit,
  onDeleteSprint,
  onStart,
  drag,
  landedId,
  reduceMotion,
}: SprintSectionProps) {
  const [expanded, setExpanded] = useState(true);
  const menuId = useId();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const menuAction = (action: () => void) => () => {
    setMenuAnchor(null);
    action();
  };
  const totalPoints = todos.reduce(
    (total, todo) => total + (todo.storyPoints ?? 0),
    0,
  );
  const dates = sprintDateRange(sprint);

  return (
    <DropSection listId={sprint.id} collapsed={!expanded} drag={drag}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={{ xs: 1, md: 2 }}
        sx={{
          alignItems: { md: "center" },
          justifyContent: "space-between",
          minHeight: 52,
          px: { xs: 1, sm: 1.5 },
          py: 1,
          bgcolor: "custom.sectionHeader",
          borderBottom: expanded ? "1px solid" : 0,
          borderColor: "divider",
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            flexWrap: "wrap",
            columnGap: 2,
            rowGap: 0.25,
            minWidth: 0,
            flex: 1,
          }}
        >
          <Stack
            direction="row"
            spacing={0.75}
            sx={{ alignItems: "center", minWidth: 0 }}
          >
            <IconButton
              size="small"
              onClick={() => setExpanded((value) => !value)}
              aria-label={expanded ? `Collapse ${sprint.name}` : `Expand ${sprint.name}`}
              aria-expanded={expanded}
              sx={{ p: 0.25 }}
            >
              {expanded ? (
                <KeyboardArrowDownOutlined fontSize="small" />
              ) : (
                <KeyboardArrowRightOutlined fontSize="small" />
              )}
            </IconButton>
            <Typography
              component="h2"
              sx={{
                color: "text.primary",
                fontWeight: 600,
                fontSize: "0.9375rem",
                overflowWrap: "anywhere",
              }}
            >
              {sprint.name}
            </Typography>
            <Box
              component="span"
              sx={{
                fontSize: "0.75rem",
                fontWeight: 600,
                px: 1,
                lineHeight: "20px",
                borderRadius: 999,
                bgcolor: "background.paper",
                border: "1px solid",
                borderColor: "divider",
                color: "text.secondary",
                flexShrink: 0,
              }}
            >
              {SPRINT_STATUS_LABELS[sprint.status]}
            </Box>
          </Stack>
          <Typography
            variant="body2"
            sx={{ pl: { xs: 4, md: 0 } }}
          >
            {[dates, `${todos.length} ${todos.length === 1 ? "todo" : "todos"}`, formatPoints(totalPoints)]
              .filter(Boolean)
              .join(" · ")}
          </Typography>
         
        </Stack>

        <Stack
          direction="row"
          spacing={0.75}
          sx={{
            alignItems: "center",
            justifyContent: { xs: "flex-start", md: "flex-end" },
            flexShrink: 0,
            pl: { xs: 4, md: 0 },
          }}
        >
          <Tooltip
            title={
              activeSprintExists
                ? "Complete the active sprint first"
                : todos.length === 0
                  ? "Add todos to this sprint first"
                  : ""
            }
          >
            <span>
              <Button
                size="small"
                onClick={() => onStart(sprint)}
                disabled={activeSprintExists || todos.length === 0}
                sx={{
                  color: "primary.main",
                  // The header is already tinted, so the stronger soft fill is needed here.
                  bgcolor: "custom.primarySoftHover",
                  fontWeight: 600,
                  "&:hover": { bgcolor: "custom.primarySoftHover", boxShadow: (theme) => `inset 0 0 0 1px ${theme.palette.primary.main}` },
                  "&.Mui-disabled": { bgcolor: "action.hover" },
                }}
              >
                Start sprint
              </Button>
            </span>
          </Tooltip>
          <IconButton
            size="small"
            onClick={(event) => setMenuAnchor(event.currentTarget)}
            aria-label={`Actions for ${sprint.name}`}
            aria-haspopup="true"
            aria-controls={menuAnchor ? menuId : undefined}
            aria-expanded={menuAnchor ? "true" : undefined}
            sx={{ width: 36, height: 36 }}
          >
            <MoreHoriz fontSize="small" />
          </IconButton>
          <Menu
            id={menuId}
            anchorEl={menuAnchor}
            open={Boolean(menuAnchor)}
            onClose={() => setMenuAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            slotProps={{ paper: { sx: { minWidth: 180 } } }}
          >
            <MenuItem onClick={menuAction(() => onEdit(sprint))}>
              <ListItemIcon>
                <EditOutlined fontSize="small" />
              </ListItemIcon>
              <ListItemText>Edit sprint</ListItemText>
            </MenuItem>
            <MenuItem onClick={menuAction(() => onDeleteSprint(sprint))} sx={{ color: "error.main" }}>
              <ListItemIcon sx={{ color: "inherit" }}>
                <DeleteOutlineRounded fontSize="small" />
              </ListItemIcon>
              <ListItemText slotProps={{ primary: { color: "inherit" } }}>Delete sprint…</ListItemText>
            </MenuItem>
          </Menu>
        </Stack>
      </Stack>

      <Collapse in={expanded}>
        <Box
          sx={{
            overflow: "hidden",
            borderBottomLeftRadius: 2,
            borderBottomRightRadius: 2,
          }}
        >
          <BacklogList
            todos={[...todos].sort((a, b) => a.order - b.order)}
            onTodoClick={onTodoClick}
            listId={sprint.id}
            isDraggable={isDraggable}
            sprints={sprints}
            onMove={onMove}
            onReorder={onReorder}
            onDelete={onDelete}
            slot={drag.slot}
            landedId={landedId}
            reduceMotion={reduceMotion}
          />
          {todos.length === 0 && (
            <Typography
              variant="body2"
              // Keeps its space under an open slot: a shrinking section would slip from under the pointer.
              sx={{ px: 2, py: 2, textAlign: "center", visibility: drag.slot ? "hidden" : undefined }}
            >
              Drag todos here from the backlog, or use a todo's menu.
            </Typography>
          )}
        </Box>
      </Collapse>
    </DropSection>
  );
}
