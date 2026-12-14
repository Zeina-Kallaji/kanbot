import { api } from './client';
import type {
  AiStatusResponse,
  ChatRequest,
  ChatResponse,
  GenerateTodosRequest,
  GenerateTodosResponse,
  PlanSprintRequest,
  PlanSprintResponse,
  SprintSummaryRequest,
  SprintSummaryResponse,
} from '../types/api';

export const getAiStatus = () => api.get<AiStatusResponse>('/ai/status');

export const generateTodos = (projectId: string, data: GenerateTodosRequest) =>
  api.post<GenerateTodosResponse>(`/projects/${projectId}/ai/generate-todos`, data);

export const planSprint = (projectId: string, data: PlanSprintRequest) =>
  api.post<PlanSprintResponse>(`/projects/${projectId}/ai/plan-sprint`, data);

export async function summarizeSprint(
  projectId: string,
  sprintId: string
): Promise<SprintSummaryResponse> {
  const data = await api.post<SprintSummaryResponse>(
    `/sprints/${sprintId}/ai/summary`,
    { projectId } satisfies SprintSummaryRequest
  );
  if (data.sprint.id !== sprintId || data.sprint.projectId !== projectId) {
    throw new Error('The server returned a summary for a different sprint.');
  }
  return data;
}

export const sendChat = (projectId: string, data: ChatRequest) =>
  api.post<ChatResponse>(`/projects/${projectId}/ai/chat`, data);
