import { setupServer } from 'msw/node';

/** Base URL of the mocked API (set as VITE_API_URL in vitest.config.ts). */
export const API = 'http://api.test/api';

/** Mock API for every test; add handlers per test with `server.use(...)`. */
export const server = setupServer();
