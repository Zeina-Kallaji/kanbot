import { useState } from 'react';
import { sendChat } from '../../api/ai';
import { useSummarizeSprint } from '../../hooks/sprints/useSummarizeSprint';
import { formatDateTime } from '../../lib/sprintFormat';
import { isShownSummarySource } from '../../demo/config';
import type { ChatMessage, Sprint, SprintSummary } from '../../types/api';

/** The server accepts at most 30 messages; keep the latest 29 plus the new one. */
const MAX_HISTORY = 29;

const summaryMessage = (summary: SprintSummary): ChatMessage => ({
  role: 'assistant',
  content: `${summary.content}\n\n_Generated ${formatDateTime(summary.generatedAt)}._`,
});

/**
 * Assistant conversation for one project (AI-1). The server stores nothing, so
 * the whole conversation is sent each time. It resets when the project changes.
 */
export function useAssistantChat(projectId: string) {
  const [conversation, setConversation] = useState<{ projectId: string; messages: ChatMessage[] }>(
    { projectId, messages: [] }
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ projectId: string; message: string; retry: () => void } | null>(null);
  const summarizeMutation = useSummarizeSprint();

  const messages = conversation.projectId === projectId ? conversation.messages : [];
  const currentError = error?.projectId === projectId ? error : null;

  function update(change: (messages: ChatMessage[]) => ChatMessage[]) {
    setConversation((current) => ({
      projectId,
      messages: change(current.projectId === projectId ? current.messages : []),
    }));
  }

  const append = (message: ChatMessage) => update((current) => [...current, message]);

  /** Sends a message; on failure the message is taken back and returned for editing. */
  async function send(prompt: string): Promise<string | null> {
    const text = prompt.trim();
    if (!text || pending) return null;
    const userMessage: ChatMessage = { role: 'user', content: text };
    const history = [...messages.slice(-MAX_HISTORY), userMessage];
    update(() => history);
    setPending(true);
    setError(null);
    try {
      const response = await sendChat(projectId, { messages: history });
      append(response.message);
      return null;
    } catch (cause) {
      update((current) => (current.at(-1) === userMessage ? current.slice(0, -1) : current));
      setError({
        projectId,
        message: cause instanceof Error ? cause.message : 'Unable to send your message.',
        retry: () => void send(text),
      });
      return text;
    } finally {
      setPending(false);
    }
  }

  /** Shows the saved AI summary of a sprint, or generates one (AI-4). */
  async function summarize(sprint: Sprint, regenerate = false) {
    const saved = isShownSummarySource(sprint.summary?.source) ? sprint.summary : null;
    if (!regenerate) append({ role: 'user', content: 'Summarize sprint' });
    if (saved && !regenerate) {
      append(summaryMessage(saved));
      return;
    }
    setError(null);
    try {
      const response = await summarizeMutation.mutateAsync({ projectId, sprintId: sprint.id });
      append(summaryMessage(response.summary));
    } catch (cause) {
      setError({
        projectId,
        message: cause instanceof Error ? cause.message : 'Unable to summarize this sprint.',
        retry: () => void summarize(sprint, true),
      });
    }
  }

  function reset() {
    update(() => []);
    setError(null);
  }

  return {
    messages,
    pending,
    summaryPending: summarizeMutation.isPending,
    error: currentError,
    clearError: () => setError(null),
    send,
    summarize,
    append,
    reset,
  };
}

export type AssistantChat = ReturnType<typeof useAssistantChat>;
