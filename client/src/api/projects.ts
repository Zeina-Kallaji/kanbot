import { api } from './client';
import type {
  ProjectWithStats,
  CreateProjectRequest,
  UpdateProjectRequest,
} from '../types/api';

interface ProjectsResponse {
  projects: ProjectWithStats[];
}

interface ProjectResponse {
  project: ProjectWithStats;
}

export const listProjects = () => api.get<ProjectsResponse>('/projects');

export const getProject = (projectId: string) =>
  api.get<ProjectResponse>(`/projects/${projectId}`);

export const createProject = (data: CreateProjectRequest) =>
  api.post<ProjectResponse>('/projects', data);

export const updateProject = (projectId: string, data: UpdateProjectRequest) =>
  api.patch<ProjectResponse>(`/projects/${projectId}`, data);

export const deleteProject = (projectId: string) =>
  api.delete(`/projects/${projectId}`);
