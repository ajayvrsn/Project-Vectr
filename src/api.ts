import { isDemo } from './environment';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function api<T>(path: string, data?: object, method = data ? 'POST' : 'GET'): Promise<T> {
  if (isDemo) {
    const { demoRequest } = await import('./demo/api');
    return demoRequest(path, data, method) as T;
  }
  const response = await fetch('/api/v1' + path, {
    method, headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined
  }).catch(() => { throw new ApiError('Cannot reach Vectr. Check your connection and retry.', 0); });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new ApiError(body?.error || 'Could not complete the request.', response.status);
  return body;
}
