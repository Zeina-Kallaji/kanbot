import { useQuery } from '@tanstack/react-query';
import { getAiStatus } from '../../api/ai';

/** GET /ai/status once per session: "mock" means answers are fake (AI-5). */
export function useAiStatus(enabled = true) {
  return useQuery({
    queryKey: ['ai', 'status'],
    queryFn: getAiStatus,
    staleTime: Infinity,
    retry: 1,
    enabled,
  });
}
