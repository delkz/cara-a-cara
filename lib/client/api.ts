import type { Action, RoomView } from '../game/types';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function call<T>(path: string, init: { body?: unknown; token?: string } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: init.body ? 'POST' : 'GET',
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.token ? { 'x-player-token': init.token } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ApiError('Sem conexão. Confira a internet e tente de novo.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new ApiError(data?.error ?? 'O servidor não respondeu direito. Tente de novo.', response.status);
  }
  return data as T;
}

export type Session = { code: string; token: string };
const roomPath = (code: string) => `/api/rooms/${encodeURIComponent(code)}`;

export const api = {
  create: (name: string) => call<Session>('/api/rooms', { body: { name } }),
  join: (code: string, name: string) => call<Session>(`${roomPath(code)}/join`, { body: { name } }),
  view: (code: string, token: string) => call<RoomView>(roomPath(code), { token }),
  act: (code: string, token: string, action: Action) =>
    call<RoomView | { left: true }>(`${roomPath(code)}/action`, { body: action, token }),
};
