import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Drawer,
  IconButton,
  InputBase,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AddRounded,
  ArrowUpwardRounded,
  CalendarMonthOutlined,
  CloseRounded,
  EditNoteRounded,
  FlagOutlined,
} from '@mui/icons-material';
import ReactMarkdown from 'react-markdown';
import kanbotLogoCircle from '../../../../design/logo/kanbot-logo-circle.svg';
import { PriorityBadge, TypeBadge } from '../../components/TodoLabels';
import { isShownSummarySource } from '../../demo/config';
import { useSprints } from '../../hooks/sprints/useSprints';
import { useTodoDetails } from '../../hooks/todos/useTodoDetails';
import { useTodos } from '../../hooks/todos/useTodos';
import type { ChatMessage, Todo } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import TodoDetailsDialog from '../backlog/components/TodoDetailsDialog';
import { mentionedTodos } from './mentionedTodos';
import type { AssistantChat } from './useAssistantChat';
import { useAiStatus } from './useAiStatus';

interface AssistantDrawerProps {
  projectId: string;
  open: boolean;
  chat: AssistantChat;
  onClose: () => void;
  onGenerateTodos: () => void;
  onPlanSprint: () => void;
}

function Robot({ size }: { size: number }) {
  return <Box component="img" src={kanbotLogoCircle} alt="" sx={{ width: size, height: size, flexShrink: 0 }} />;
}

function Suggestion({ icon, title, hint, disabled, onClick }: { icon: ReactNode; title: string; hint: string; disabled?: boolean; onClick: () => void }) {
  return (
    <ButtonBase
      onClick={onClick}
      disabled={disabled}
      sx={{
        width: '100%',
        justifyContent: 'flex-start',
        textAlign: 'left',
        gap: 1.75,
        px: 2,
        py: 1.5,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '16px',
        bgcolor: 'background.paper',
        transition: 'border-color 0.15s, background-color 0.15s',
        '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
        '&.Mui-disabled': { opacity: 0.5 },
      }}
    >
      <Box component="span" sx={{ color: 'primary.main', display: 'flex' }}>
        {icon}
      </Box>
      <Box component="span">
        <Typography component="span" sx={{ display: 'block', fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography component="span" variant="body2" color="textSecondary" sx={{ display: 'block' }}>
          {hint}
        </Typography>
      </Box>
    </ButtonBase>
  );
}

/** A todo the assistant mentioned, as a small card that opens its details. */
function MentionedTodo({ todo, onOpen }: { todo: Todo; onOpen: () => void }) {
  return (
    <ButtonBase
      onClick={onOpen}
      aria-label={`Open ${todo.key}: ${todo.title}`}
      sx={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        px: 1.5,
        py: 1.25,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: '12px',
        bgcolor: 'background.paper',
        '&:hover': { borderColor: 'primary.main' },
      }}
    >
      <Typography component="span" sx={{ display: 'block', fontWeight: 600, lineHeight: 1.4, mb: 0.75, overflowWrap: 'anywhere' }}>
        {todo.title}
      </Typography>
      <Stack component="span" direction="row" sx={{ alignItems: 'center', gap: '6px' }}>
        <TypeBadge type={todo.type} />
        <PriorityBadge priority={todo.priority} />
        <Typography component="span" variant="caption" color="textSecondary" sx={{ ml: 'auto', fontWeight: 500 }}>
          {todo.key}
        </Typography>
      </Stack>
    </ButtonBase>
  );
}

const bubbleSx = {
  px: 2,
  py: 1.25,
  overflowWrap: 'anywhere',
  lineHeight: 1.55,
  minWidth: 0,
  '& p': { my: 0.75 },
  '& h1, & h2, & h3': { fontSize: '0.875rem', fontWeight: 600, mt: 1.25, mb: 0.5 },
  '& ul, & ol': { my: 0.75, pl: 2.5 },
  '& li': { my: 0.25 },
  '& pre': { overflowX: 'auto' },
  '& > *:first-of-type': { mt: 0 },
  '& > *:last-child': { mb: 0 },
} as const;

function Bubble({ message, todos, onOpenTodo }: { message: ChatMessage; todos: Todo[]; onOpenTodo: (todo: Todo) => void }) {
  if (message.role === 'user') {
    return (
      <Box sx={{ ...bubbleSx, alignSelf: 'flex-end', maxWidth: '82%', borderRadius: '20px 20px 6px 20px', bgcolor: 'action.selected' }}>
        <ReactMarkdown>{message.content}</ReactMarkdown>
      </Box>
    );
  }
  return (
    <Stack direction="row" sx={{ alignItems: 'flex-end', gap: 1, maxWidth: '94%' }}>
      <Robot size={28} />
      <Box
        sx={{
          ...bubbleSx,
          borderRadius: '20px 20px 20px 6px',
          bgcolor: 'info.light',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <ReactMarkdown>{message.content}</ReactMarkdown>
        {todos.length > 0 && (
          <Stack sx={{ gap: 1, mt: 1.25 }}>
            {todos.map((todo) => (
              <MentionedTodo key={todo.id} todo={todo} onOpen={() => onOpenTodo(todo)} />
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}

function TypingBubble() {
  return (
    <Stack direction="row" role="status" aria-label="Kanbot is typing" sx={{ alignItems: 'flex-end', gap: 1 }}>
      <Robot size={28} />
      <Stack
        direction="row"
        sx={{
          gap: '5px',
          px: 2.25,
          py: 2,
          borderRadius: '20px 20px 20px 6px',
          bgcolor: 'info.light',
          border: '1px solid',
          borderColor: 'divider',
          '@keyframes kanbot-typing': {
            '0%, 60%, 100%': { opacity: 0.3, transform: 'none' },
            '30%': { opacity: 1, transform: 'translateY(-3px)' },
          },
          '& > span': {
            width: 7,
            height: 7,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            animation: 'kanbot-typing 1.2s infinite ease-in-out',
          },
          '& > span:nth-of-type(2)': { animationDelay: '0.15s' },
          '& > span:nth-of-type(3)': { animationDelay: '0.3s' },
        }}
      >
        <span />
        <span />
        <span />
      </Stack>
    </Stack>
  );
}

/** "Ask AI" side panel: welcome with suggestions, then the conversation (AI-1, AI-5). */
export default function AssistantDrawer({
  projectId,
  open,
  chat,
  onClose,
  onGenerateTodos,
  onPlanSprint,
}: AssistantDrawerProps) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const aiStatusQuery = useAiStatus(open);
  const sprintsQuery = useSprints(projectId, open);
  const todosQuery = useTodos(projectId, {}, open && chat.messages.length > 0);
  const todoDetails = useTodoDetails(projectId);

  const sprints = sprintsQuery.data?.sprints ?? [];
  const summarizableSprint =
    sprints.find((sprint) => sprint.status === 'active') ??
    sprints.find((sprint) => sprint.status === 'completed') ??
    null;
  const hasSavedSummary = isShownSummarySource(summarizableSprint?.summary?.source);
  const busy = chat.pending || chat.summaryPending;
  const isEmpty = chat.messages.length === 0 && !busy;
  const firstName = user?.name.trim().split(/\s+/)[0];

  const allTodos = todosQuery.data?.todos;
  const todosByMessage = useMemo(
    () => chat.messages.map((message) => (message.role === 'assistant' ? mentionedTodos(message.content, allTodos ?? []) : [])),
    [chat.messages, allTodos]
  );

  useEffect(() => {
    if (!isEmpty) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chat.messages, busy, isEmpty]);

  async function submit() {
    const draft = text;
    if (!draft.trim() || busy) return;
    setText('');
    const restored = await chat.send(draft);
    if (restored !== null) setText(restored);
  }

  const summarize = (regenerate = false) => {
    if (summarizableSprint) void chat.summarize(summarizableSprint, regenerate);
  };

  return (
    <>
      <Drawer
        anchor="right"
        open={open}
        onClose={onClose}
        slotProps={{
          paper: {
            'aria-label': 'Kanbot Assistant',
            sx: {
              // A floating panel on larger screens, the full screen on phones.
              width: { xs: '100%', sm: 420 },
              maxWidth: '100vw',
              height: { xs: '100dvh', sm: 'calc(100dvh - 24px)' },
              m: { xs: 0, sm: 1.5 },
              borderRadius: { xs: 0, sm: '20px' },
              border: { xs: 0, sm: '1px solid' },
              borderColor: { xs: 'divider', sm: 'divider' },
              bgcolor: 'background.paper',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            },
          },
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, pl: 2.25, pr: 1.25, pt: 1.5, pb: 1 }}>
          <Typography component="h2" sx={{ fontSize: '0.9375rem', fontWeight: 600 }}>
            Kanbot
          </Typography>
          {aiStatusQuery.data?.mode === 'mock' && (
            <Tooltip title="Answers come from simple rules, not a real AI model">
              <Box
                component="span"
                sx={{ ml: 1, px: 1, borderRadius: 999, bgcolor: 'warning.light', color: 'warning.main', fontSize: '0.75rem', fontWeight: 600, lineHeight: '22px' }}
              >
                Mock AI
              </Box>
            </Tooltip>
          )}
          <Box sx={{ flex: 1 }} />
          {chat.messages.length > 0 && (
            <Button size="small" startIcon={<EditNoteRounded />} onClick={chat.reset} disabled={busy} sx={{ color: 'text.secondary' }}>
              New chat
            </Button>
          )}
          <IconButton aria-label="Close assistant" onClick={onClose} sx={{ color: 'text.secondary' }}>
            <CloseRounded fontSize="small" />
          </IconButton>
        </Stack>

        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 2.25, py: 1.25 }}>
          {aiStatusQuery.error && (
            <Alert
              severity="error"
              sx={{ mb: 2 }}
              action={
                <Button color="inherit" size="small" onClick={() => void aiStatusQuery.refetch()}>
                  Try again
                </Button>
              }
            >
              I can't be reached right now: {aiStatusQuery.error.message}
            </Alert>
          )}

          {isEmpty ? (
            <Stack sx={{ minHeight: aiStatusQuery.error ? 'auto' : '100%', justifyContent: 'center', gap: 3.5, py: 2 }}>
              <Stack sx={{ alignItems: 'center', textAlign: 'center', gap: 2 }}>
                <Robot size={88} />
                <Box>
                  <Typography component="h3" sx={{ fontSize: '1.375rem', fontWeight: 700, letterSpacing: '-0.01em' }}>
                    Hi{firstName ? ` ${firstName}` : ''}, I'm Kanbot
                  </Typography>
                  <Typography color="textSecondary" sx={{ fontSize: '0.9375rem', mt: 0.5 }}>
                    What can I help you with today?
                  </Typography>
                </Box>
              </Stack>
              <Stack sx={{ gap: 1.25 }}>
                <Suggestion
                  icon={<AddRounded fontSize="small" />}
                  title="Turn an idea into todos"
                  hint="Describe it, then pick what to keep"
                  onClick={onGenerateTodos}
                />
                <Suggestion
                  icon={<CalendarMonthOutlined fontSize="small" />}
                  title="Plan the next sprint"
                  hint="I suggest todos that fit your capacity"
                  onClick={onPlanSprint}
                />
                {summarizableSprint && (
                  <Suggestion
                    icon={<FlagOutlined fontSize="small" />}
                    title={
                      summarizableSprint.status === 'active'
                        ? `See how ${summarizableSprint.name} is going`
                        : `Look back at ${summarizableSprint.name}`
                    }
                    hint="A short summary in plain words"
                    onClick={() => summarize()}
                  />
                )}
              </Stack>
            </Stack>
          ) : (
            <Stack role="log" aria-live="polite" aria-label="Conversation" sx={{ gap: 2.25 }}>
              {chat.messages.map((message, index) => (
                <Bubble
                  key={`${index}-${message.role}`}
                  message={message}
                  todos={todosByMessage[index] ?? []}
                  onOpenTodo={todoDetails.open}
                />
              ))}
              {busy && <TypingBubble />}
              <div ref={messagesEndRef} />
            </Stack>
          )}
          {chat.error && (
            <Alert
              severity="error"
              sx={{ mt: 2 }}
              onClose={chat.clearError}
              action={
                <Button color="inherit" size="small" onClick={chat.error.retry}>
                  Try again
                </Button>
              }
            >
              {chat.error.message}
            </Alert>
          )}
        </Box>

        {!isEmpty && (
          <Stack
            direction="row"
            role="group"
            aria-label="Quick actions"
            sx={{
              gap: 1,
              px: 2.25,
              pt: 1,
              pb: 0.5,
              flexWrap: 'wrap',
              '& .MuiButton-root': { minHeight: 34, px: 1.75, borderRadius: 999, fontWeight: 500 },
            }}
          >
            <Button size="small" variant="outlined" color="inherit" onClick={onGenerateTodos}>
              Create todos
            </Button>
            <Button size="small" variant="outlined" color="inherit" onClick={onPlanSprint}>
              Plan sprint
            </Button>
            {summarizableSprint && (
              <Button size="small" variant="outlined" color="inherit" disabled={busy} onClick={() => summarize(hasSavedSummary)}>
                {hasSavedSummary ? 'New summary' : 'Summarize sprint'}
              </Button>
            )}
          </Stack>
        )}

        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          sx={{ px: 2, pt: 1.25, pb: 'calc(14px + env(safe-area-inset-bottom))' }}
        >
          <Stack
            direction="row"
            sx={{
              alignItems: 'flex-end',
              gap: 1,
              pl: 2.25,
              pr: 0.75,
              py: 0.75,
              border: '1px solid',
              borderColor: 'custom.fieldBorder',
              borderRadius: '24px',
              bgcolor: 'background.paper',
              '&:focus-within': { borderColor: 'primary.main', boxShadow: (t) => `0 0 0 3px ${t.palette.custom.focusRing}` },
            }}
          >
            <InputBase
              fullWidth
              multiline
              maxRows={5}
              autoFocus
              placeholder={isEmpty ? 'Ask me anything about the project' : 'Reply to Kanbot'}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void submit();
                }
              }}
              inputProps={{ 'aria-label': 'Message Kanbot' }}
              sx={{ py: 1, fontSize: '0.875rem' }}
            />
            <IconButton
              type="submit"
              aria-label="Send message"
              disabled={!text.trim() || busy}
              sx={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                flexShrink: 0,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                '&:hover': { bgcolor: 'primary.dark' },
                '&.Mui-disabled': { bgcolor: 'action.selected', color: 'text.disabled' },
              }}
            >
              <ArrowUpwardRounded fontSize="small" />
            </IconButton>
          </Stack>
          <Typography variant="caption" color="textSecondary" sx={{ display: 'block', textAlign: 'center', mt: 1 }}>
            Kanbot can make mistakes, so check before saving.
          </Typography>
        </Box>
      </Drawer>

      <TodoDetailsDialog
        {...todoDetails.dialogProps}
        sprints={sprints.filter((sprint) => sprint.status !== 'completed').map(({ id, name }) => ({ id, name }))}
      />
    </>
  );
}
