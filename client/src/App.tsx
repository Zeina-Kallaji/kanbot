import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import AuthProvider from './features/auth/AuthProvider';
import LoadingSpinner from './components/LoadingSpinner';

/**
 * Root route element: provides authentication to every route.
 * Rendered inside the router so AuthProvider can use router hooks.
 */
export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<LoadingSpinner fullPage message="Loading..." />}>
        <Outlet />
      </Suspense>
    </AuthProvider>
  );
}
