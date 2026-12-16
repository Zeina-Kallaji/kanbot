import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { API, server } from '../test/server';
import { ApiError, api, setUnauthorizedCallback } from './client';

const unauthorized = () =>
  HttpResponse.json(
    { error: { code: 'UNAUTHORIZED', message: 'Your session has expired.' } },
    { status: 401 }
  );

async function caught(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    return error as ApiError;
  }
  throw new Error('Expected the request to fail');
}

describe('api client', () => {
  afterEach(() => setUnauthorizedCallback(() => undefined));

  it('returns the JSON body and sends the saved token', async () => {
    localStorage.setItem('kanbot_token', 'token-1');
    let authorization: string | null = null;
    server.use(
      http.get(`${API}/projects`, ({ request }) => {
        authorization = request.headers.get('authorization');
        return HttpResponse.json({ projects: [] });
      })
    );

    await expect(api.get('/projects')).resolves.toEqual({ projects: [] });
    expect(authorization).toBe('Bearer token-1');
  });

  it('turns an error body into an ApiError with field details', async () => {
    server.use(
      http.post(`${API}/projects`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid request',
              details: [{ path: 'name', message: 'Name is required' }],
            },
          },
          { status: 400 }
        )
      )
    );

    const error = await caught(api.post('/projects', {}));
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_ERROR', message: 'Invalid request' });
    expect(error.details).toEqual([{ path: 'name', message: 'Name is required' }]);
  });

  it('uses a readable message when the error body is not JSON', async () => {
    server.use(http.get(`${API}/projects`, () => new HttpResponse('Bad gateway', { status: 502 })));

    const error = await caught(api.get('/projects'));
    expect(error.status).toBe(502);
    expect(error.message).toBe('The server is temporarily unavailable. Please try again.');
  });

  it('reports a network failure as "cannot reach the server"', async () => {
    server.use(http.get(`${API}/projects`, () => HttpResponse.error()));

    const error = await caught(api.get('/projects'));
    expect(error.status).toBe(0);
    expect(error.message).toMatch(/cannot reach the server/i);
  });

  it('ends the session once for a burst of 401 responses', async () => {
    localStorage.setItem('kanbot_token', 'expired');
    const onUnauthorized = vi.fn(() => localStorage.removeItem('kanbot_token'));
    setUnauthorizedCallback(onUnauthorized);
    server.use(http.get(`${API}/*`, unauthorized));

    await Promise.allSettled([api.get('/projects'), api.get('/sprints'), api.get('/todos')]);

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not end the session for a failed login or without a token', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedCallback(onUnauthorized);
    server.use(http.post(`${API}/auth/login`, unauthorized), http.get(`${API}/projects`, unauthorized));

    localStorage.setItem('kanbot_token', 'token-1');
    await caught(api.post('/auth/login', { email: 'a@b.c', password: 'x' }));
    localStorage.removeItem('kanbot_token');
    await caught(api.get('/projects'));

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('accepts an empty 204 for delete but not for a read', async () => {
    server.use(
      http.delete(`${API}/todos/1`, () => new HttpResponse(null, { status: 204 })),
      http.get(`${API}/todos/1`, () => new HttpResponse(null, { status: 204 }))
    );

    await expect(api.delete('/todos/1')).resolves.toBeUndefined();
    const error = await caught(api.get('/todos/1'));
    expect(error.message).toMatch(/empty response/i);
  });
});
