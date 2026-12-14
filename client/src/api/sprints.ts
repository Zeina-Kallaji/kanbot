import { api } from './client';
import type {
  CreateSprintRequest,
  CompleteSprintRequest,
  CompleteSprintResponse,
  Sprint,
  SprintBoardResponse,
  SprintListResponse,
  StartSprintRequest,
  UpdateSprintRequest,
} from '../types/api';

interface SprintResponse {
  sprint: Sprint;
}

export const listSprints = (projectId: string) =>
  api.get<SprintListResponse>(`/projects/${projectId}/sprints`);

export const getSprintBoard = (sprintId: string) =>
  api.get<SprintBoardResponse>(`/sprints/${sprintId}/todos`);

export const createSprint = (projectId: string, data: CreateSprintRequest) =>
  api.post<SprintResponse>(`/projects/${projectId}/sprints`, data);

export const updateSprint = (sprintId: string, data: UpdateSprintRequest) =>
  api.patch<SprintResponse>(`/sprints/${sprintId}`, data);

export const deleteSprint = (sprintId: string) => api.delete(`/sprints/${sprintId}`);

export const startSprint = (sprintId: string, data: StartSprintRequest) =>
  api.post<SprintResponse>(`/sprints/${sprintId}/start`, data);

export const completeSprint = (sprintId: string, data: CompleteSprintRequest) =>
  api.post<CompleteSprintResponse>(`/sprints/${sprintId}/complete`, data);
