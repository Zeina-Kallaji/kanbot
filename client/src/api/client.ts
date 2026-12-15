import type { ApiErrorBody, ErrorCode } from '../types/api';
import { DEMO_MODE } from '../demo/config';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    public details?: { path: string; message: string }[]
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function fieldErrors(error: unknown): Record<string, string> {
  if (error instanceof ApiError && error.details) {
    return error.details.reduce((acc, detail) => {
      acc[detail.path] = detail.message;
      return acc;
    }, {} as Record<string, string>);
  }
  return {};
}

let onUnauthorizedCallback: (() => void) | null = null;

export function setUnauthorizedCallback(callback: () => void) {
  onUnauthorizedCallback = callback;
}

function getToken(): string | null {
  return localStorage.getItem('kanbot_token');
}

async function readErrorBody(response: Response): Promise<ApiErrorBody | null> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return null;
  try {
    return (await response.json()) as ApiErrorBody;
  } catch {
    return null;
  }
}

function fallbackErrorCode(status: number): ErrorCode {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 429) return 'RATE_LIMITED';
  return 'INTERNAL_ERROR';
}

function fallbackErrorMessage(status: number): string {
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status === 502 || status === 503 || status === 504) {
    return 'The server is temporarily unavailable. Please try again.';
  }
  return `Request failed (${status}). Please try again.`;
}

async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown
): Promise<T | undefined> {
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
  const url = `${baseUrl}${path}`;
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  try {
    const response = DEMO_MODE
      ? await (await import('../demo/server')).handleDemoRequest(
          method,
          path,
          body ? JSON.parse(JSON.stringify(body)) : undefined,
          token
        )
      : await fetch(url, {
          method,
          headers,
          body: body ? JSON.stringify(body) : undefined,
        });
    
    if (response.status === 204) {
      return undefined;
    }
    
    if (!response.ok) {
      const errorBody = await readErrorBody(response);

      // Only the first 401 of a burst ends the session: the callback clears
      // the token, so later parallel 401s see no token and are ignored.
      if (
        response.status === 401 &&
        !path.includes('/auth/login') &&
        token &&
        getToken() === token
      ) {
        onUnauthorizedCallback?.();
      }

      throw new ApiError(
        response.status,
        errorBody?.error?.code ?? fallbackErrorCode(response.status),
        errorBody?.error?.message ?? fallbackErrorMessage(response.status),
        errorBody?.error?.details
      );
    }
    
    const data = await response.json();
    return data as T;
    
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    
    if (error instanceof TypeError) {
      throw new ApiError(
        0,
        'INTERNAL_ERROR',
        'Cannot reach the server. Is it running?'
      );
    }
    
    throw new ApiError(
      500,
      'INTERNAL_ERROR',
      'An unexpected error occurred. Please try again.'
    );
  }
}

/** Like `request`, but a missing body is an error: for endpoints that always return JSON. */
async function requestData<T>(
  method: 'GET' | 'POST' | 'PATCH',
  path: string,
  body?: unknown
): Promise<T> {
  const data = await request<T>(method, path, body);
  if (data === undefined) {
    throw new ApiError(500, 'INTERNAL_ERROR', 'The server returned an empty response.');
  }
  return data;
}

export const api = {
  get: <T>(path: string) => requestData<T>('GET', path),
  post: <T>(path: string, body?: unknown) => requestData<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => requestData<T>('PATCH', path, body),
  delete: async (path: string): Promise<void> => {
    await request<void>('DELETE', path);
  },
};
