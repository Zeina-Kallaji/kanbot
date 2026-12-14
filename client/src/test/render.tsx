import type { ReactElement, ReactNode } from 'react';
import { render, renderHook } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { ThemeModeProvider } from '../theme/ThemeModeProvider';

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
}

interface Options {
  queryClient?: QueryClient;
  route?: string;
}

function Providers({ children, queryClient, route = '/' }: Options & { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient ?? createTestQueryClient()}>
      <ThemeModeProvider>
        <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
      </ThemeModeProvider>
    </QueryClientProvider>
  );
}

/** Render with React Query, the app theme (light: jsdom has no dark preference) and a router; returns a userEvent instance too. */
export function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const queryClient = options.queryClient ?? createTestQueryClient();
  return {
    user: userEvent.setup(),
    queryClient,
    ...render(ui, {
      wrapper: ({ children }) => (
        <Providers {...options} queryClient={queryClient}>
          {children}
        </Providers>
      ),
    }),
  };
}

export function renderHookWithClient<T>(hook: () => T, queryClient = createTestQueryClient()) {
  return {
    queryClient,
    ...renderHook(hook, {
      wrapper: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
    }),
  };
}
