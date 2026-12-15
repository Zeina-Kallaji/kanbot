/**
 * Demo mode: the app runs without a backend. Every API call is answered in
 * the browser (see ./server.ts) and the data lives in localStorage.
 * Turn it on with VITE_DEMO_MODE=true (see client/.env.production).
 */
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

export const DEMO_STORAGE_KEY = 'kanbot_demo_db_v1';
export const DEMO_CREDENTIALS = { email: 'demo@kanbot.dev', password: 'password123' } as const;
export const REPO_URL = 'https://github.com/Zeina-Kallaji/kanbot';

/** Forgets every change made in this browser; the seed data comes back on the next request. */
export function resetDemoData() {
  localStorage.removeItem(DEMO_STORAGE_KEY);
  window.location.reload();
}

/**
 * Saved sprint summaries are shown only when a real AI wrote them; in demo
 * mode the template summary (source "mock") is shown too.
 */
export const isShownSummarySource = (source: string | undefined) =>
  source === 'ai' || (DEMO_MODE && source === 'mock');
