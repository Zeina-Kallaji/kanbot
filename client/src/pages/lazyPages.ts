import { lazy } from 'react';

// Each page is split into its own chunk and loaded on first visit.
export const LoginPage = lazy(() => import('../features/auth/LoginPage'));
export const RegisterPage = lazy(() => import('../features/auth/RegisterPage'));
export const ProjectsPage = lazy(() => import('../features/projects/ProjectsPage'));
export const BacklogPage = lazy(() => import('../features/backlog/BacklogPage'));
export const BoardPage = lazy(() => import('../features/board/BoardPage'));
export const SprintsPage = lazy(() => import('../features/sprints/SprintsPage'));
export const NotFoundPage = lazy(() => import('./NotFoundPage'));
