import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from './App';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './features/auth/ProtectedRoute';
import GuestRoute from './features/auth/GuestRoute';
import RouteErrorPage from './pages/RouteErrorPage';
import {
  BacklogPage,
  BoardPage,
  LoginPage,
  NotFoundPage,
  ProjectsPage,
  RegisterPage,
  SprintsPage,
} from './pages/lazyPages';

/**
 * Application router.
 * AuthProvider lives in <App />, the root route element, so it can use router hooks.
 * Page errors are caught per area: inside the app layout for signed-in pages
 * (the sidebar stays usable), and at the root for everything else.
 */
export const router = createBrowserRouter([
  {
    element: <App />,
    errorElement: <RouteErrorPage />,
    children: [
      // Guest routes (login, register): no layout
      {
        path: '/login',
        element: (
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        ),
      },
      {
        path: '/register',
        element: (
          <GuestRoute>
            <RegisterPage />
          </GuestRoute>
        ),
      },

      // Protected routes: with AppLayout
      {
        element: (
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        ),
        children: [
          {
            errorElement: <RouteErrorPage />,
            children: [
              { path: '/', element: <Navigate to="/projects" replace /> },
              { path: '/projects', element: <ProjectsPage /> },
              { path: '/projects/:projectId/backlog', element: <BacklogPage /> },
              { path: '/projects/:projectId/sprint', element: <Navigate to="../board" replace /> },
              { path: '/projects/:projectId/board', element: <BoardPage /> },
              { path: '/projects/:projectId/sprints', element: <SprintsPage /> },
              { path: '/projects/:projectId/sprints/:sprintId', element: <SprintsPage /> },
            ],
          },
        ],
      },

      // 404 Not Found
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
