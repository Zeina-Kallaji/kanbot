import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Drawer,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { CloseOutlined, ReplayOutlined, SendOutlined, SmartToy } from '@mui/icons-material';
import ReactMarkdown from 'react-markdown';
import kanbotLogoCircle from '../../../../design/logo/kanbot-logo-circle.svg';
import { useSprints } from '../../hooks/sprints/useSprints';
import type { AssistantChat } from './useAssistantChat';
import { useAiStatus } from './useAiStatus';
import { isShownSummarySource } from '../../demo/config';

interface AssistantDrawerProps {
  projectId: string;
  open: boolean;
  chat: AssistantChat;
  onClose: () => void;
  onGenerateTodos: () => void;
  onPlanSprint: () => void;
}

/** "Ask AI" side panel: quick actions, conversation and input (AI-1, AI-5). */
export default function AssistantDrawer({
  projectId,
  open,
  chat,
  onClose,
  onGenerateTodos,
  onPlanSprint,
}: AssistantDrawerProps) {
  const [text, setText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const aiStatusQuery = useAiStatus(open);
  const sprintsQuery = useSprints(projectId, open);
  const sprints = sprintsQuery.data?.sprints ?? [];
  const summarizableSprint =
    sprints.find((sprint) => sprint.status === 'active') ??
    sprints.find((sprint) => sprint.status === 'completed') ??
    null;
  const hasSavedSummary = isShownSummarySource(summarizableSprint?.summary?.source);
  const busy = chat.pending || chat.summaryPending;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chat.messages, busy]);

  async function submit() {
    const draft = text;
    setText('');
    const restored = await chat.send(draft);
    if (restored !== null) setText(restored);
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          'aria-label': 'Kanbot Assistant',
          sx: { width: { xs: '100%', sm: 380 }, maxWidth: '100vw', display: 'flex', flexDirection: 'column' },
        },
      }}
    >
      {/* Header */}
      <Box sx={{ px: 2, pt: 1.5, pb: 1 }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <SmartToy sx={{ fontSize: 24, color: 'primary.main', flexShrink: 0 }} />
            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
              Kanbot Assistant
            </Typography>
            {aiStatusQuery.data?.mode === 'mock' && (
              <Typography variant="caption" sx={{ px: 0.75, py: 0.25, borderRadius: 1, bgcolor: 'warning.light' }}>
                Mock AI
              </Typography>
            )}
            {aiStatusQuery.isLoading && <CircularProgress size={14} aria-label="Checking AI status" />}
          </Stack>
          <IconButton aria-label="Close assistant" onClick={onClose} size="small">
            <CloseOutlined fontSize="small" />
          </IconButton>
        </Stack>
      </Box>
      <Divider />

      {/* Quick actions */}
      <Stack direction="row" spacing={0.75} sx={{ p: 1.5, overflowX: 'auto', flexShrink: 0 }}>
        <Button size="small" variant="outlined" onClick={onGenerateTodos}>
          Create todos
        </Button>
        <Button size="small" variant="outlined" onClick={onPlanSprint}>
          Plan sprint
        </Button>
        <Button
          size="small"
          variant="outlined"
          disabled={!summarizableSprint || busy}
          onClick={() => summarizableSprint && void chat.summarize(summarizableSprint)}
        >
          {chat.summaryPending ? (
            <CircularProgress size={16} aria-label="Summarizing" />
          ) : hasSavedSummary ? (
            'View summary'
          ) : (
            'Summarize sprint'
          )}
        </Button>
        {summarizableSprint && hasSavedSummary && (
          <Button
            size="small"
            variant="outlined"
            aria-label="Regenerate sprint summary"
            title="Regenerate sprint summary"
            disabled={busy}
            onClick={() => void chat.summarize(summarizableSprint, true)}
            sx={{ minWidth: 36, px: 0.75 }}
          >
            <ReplayOutlined fontSize="small" />
          </Button>
        )}
      </Stack>
      <Divider />

      {/* Conversation */}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 1.5, py: 1 }}>
        <Stack spacing={1.5} role="log" aria-live="polite" aria-label="Conversation">
          {aiStatusQuery.error && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => void aiStatusQuery.refetch()}>
                  Try again
                </Button>
              }
            >
              AI status is unavailable: {aiStatusQuery.error.message}
            </Alert>
          )}
          {chat.messages.length === 0 && (
            <Box sx={{ maxWidth: '90%', p: 1.25, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
              <Typography variant="body2">
                Ask a question about your project or choose a quick action above.
              </Typography>
            </Box>
          )}
          {chat.messages.map((message, index) => (
            <Stack
              key={`${index}-${message.role}`}
              direction={message.role === 'assistant' ? 'row' : 'row-reverse'}
              spacing={0.75}
              sx={{ alignItems: 'flex-start' }}
            >
              {message.role === 'assistant' && (
                <Box component="img" src={kanbotLogoCircle} alt="" sx={{ width: 22, height: 22, flexShrink: 0 }} />
              )}
              <Box
                sx={{
                  maxWidth: '88%',
                  px: 1.25,
                  py: 0.75,
                  borderRadius: 2,
                  bgcolor: message.role === 'user' ? 'action.selected' : 'info.light',
                  border: message.role === 'assistant' ? '1px solid' : 'none',
                  borderColor: 'divider',
                  overflowWrap: 'anywhere',
                  '& p': { my: 0.5 },
                  '& ul, & ol': { mt: 0.5, mb: 0.5, pl: 2.5 },
                  '& pre': { overflowX: 'auto' },
                }}
              >
                <ReactMarkdown>{message.content}</ReactMarkdown>
              </Box>
            </Stack>
          ))}
          {chat.error && (
            <Alert
              severity="error"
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
          {busy && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
              <CircularProgress size={16} />
              <Typography variant="body2">Thinking…</Typography>
            </Stack>
          )}
          <div ref={messagesEndRef} />
        </Stack>
      </Box>
      <Divider />

      {/* Input */}
      <Box sx={{ p: 1.5 }}>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-end' }}>
          <TextField
            fullWidth
            multiline
            maxRows={4}
            size="small"
            placeholder="Ask Kanbot…"
            value={text}
            disabled={chat.pending}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            slotProps={{ htmlInput: { 'aria-label': 'Message Kanbot' } }}
          />
          <Button
            variant="contained"
            aria-label="Send message"
            onClick={() => void submit()}
            disabled={!text.trim() || chat.pending}
            sx={{ minWidth: 44, px: 1.25, py: 1 }}
          >
            <SendOutlined fontSize="small" />
          </Button>
        </Stack>
        <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.75 }}>
          <Typography variant="caption" color="text.secondary">
            AI can make mistakes. Review before saving.
          </Typography>
          <Button size="small" onClick={chat.reset} sx={{ minWidth: 0, p: 0, fontSize: 11 }}>
            New chat
          </Button>
        </Stack>
      </Box>
    </Drawer>
  );
}
