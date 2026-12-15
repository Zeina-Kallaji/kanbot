import type { Sprint, SprintSummary } from '../../types/api';
import { useSummarizeSprint } from './useSummarizeSprint';
import { isShownSummarySource } from '../../demo/config';

/**
 * AI summary state for one sprint: the saved summary (real AI only, AI-4),
 * whether a generation is running, its error, and a `generate` action.
 * The saved summary comes from the sprint itself; the mutation writes the
 * new one into the sprint caches, so no local copy is needed.
 */
export function useSprintSummary(projectId: string, sprint: Sprint | null) {
  const mutation = useSummarizeSprint();
  const forThisSprint = sprint !== null && mutation.variables?.sprintId === sprint.id;

  const summary: SprintSummary | null =
    isShownSummarySource(sprint?.summary?.source) ? sprint!.summary : null;

  return {
    summary,
    isPending: forThisSprint && mutation.isPending,
    error: forThisSprint && mutation.error ? mutation.error.message : null,
    generate: () => {
      if (!sprint || (forThisSprint && mutation.isPending)) return;
      mutation.mutate({ projectId, sprintId: sprint.id });
    },
  };
}
