import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { AssistantContext, type AssistantActions } from './AssistantContext';
import { useAssistantChat } from './useAssistantChat';

// The assistant (and react-markdown) loads only when first opened.
const AssistantDrawer = lazy(() => import('./AssistantDrawer'));
const GenerateTodosDialog = lazy(() => import('./GenerateTodosDialog'));
const PlanSprintDialog = lazy(() => import('./PlanSprintDialog'));

type AiDialog = 'generate' | 'plan' | null;

interface AssistantProviderProps {
  /** Current project, or '' outside a project (the assistant is then unavailable). */
  projectId: string;
  children: ReactNode;
}

/**
 * Owns the AI assistant: the "Ask AI" drawer, the Generate todos and Plan
 * sprint dialogs, and the conversation. Pages open them through
 * `useAssistantActions()`.
 */
export default function AssistantProvider({ projectId, children }: AssistantProviderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Keep the drawer mounted after the first open so its close animation runs.
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [dialog, setDialog] = useState<AiDialog>(null);
  const chat = useAssistantChat(projectId);

  const actions = useMemo<AssistantActions>(
    () => ({
      openAssistant: () => {
        setDrawerMounted(true);
        setDrawerOpen(true);
      },
      openGenerateTodos: () => setDialog('generate'),
      openPlanSprint: () => setDialog('plan'),
    }),
    []
  );

  const plural = (count: number) => `${count} todo${count === 1 ? '' : 's'}`;

  return (
    <AssistantContext.Provider value={actions}>
      {children}
      {projectId && (
        <Suspense fallback={null}>
          {drawerMounted && (
            <AssistantDrawer
              projectId={projectId}
              open={drawerOpen}
              chat={chat}
              onClose={() => setDrawerOpen(false)}
              onGenerateTodos={actions.openGenerateTodos}
              onPlanSprint={actions.openPlanSprint}
            />
          )}
          {dialog === 'generate' && (
            <GenerateTodosDialog
              projectId={projectId}
              open
              onClose={() => setDialog(null)}
              onAdded={(count) =>
                chat.append({ role: 'assistant', content: `Added ${plural(count)} to the backlog.` })
              }
            />
          )}
          {dialog === 'plan' && (
            <PlanSprintDialog
              projectId={projectId}
              open
              onClose={() => setDialog(null)}
              onCreated={(name, count) =>
                chat.append({ role: 'assistant', content: `Created ${name} with ${plural(count)}.` })
              }
            />
          )}
        </Suspense>
      )}
    </AssistantContext.Provider>
  );
}
