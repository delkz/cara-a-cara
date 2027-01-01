'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Action, RoomView } from './types';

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

/** localStorage que não quebra o jogo em aba anônima ou com armazenamento cheio. */
export const local = {
  get<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
  remove(key: string) {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};

export const NAME_KEY = 'cara-a-cara:nome';
const tokenKey = (code: string) => `cara-a-cara:sala:${code}`;

export async function enterRoom(name: string, code?: string) {
  const path = code ? `/api/rooms/${encodeURIComponent(code)}/join` : '/api/rooms';
  const session = await call<{ code: string; token: string }>(path, { body: { name } });
  local.set(NAME_KEY, name.trim());
  local.set(tokenKey(session.code), session.token);
  return session;
}

/**
 * Ritmo das consultas. Na própria vez quase nada muda sem passar por este celular,
 * então dá para consultar pouco; quem espera precisa ver a vez mudar.
 */
function pollDelay(view: RoomView | null, quietMs: number) {
  if (quietMs > 10 * 60_000) return 10_000;
  const turn = view?.round?.turn;
  if (!turn) return 2_000;
  return turn.playerId === view.meId ? 15_000 : 3_000;
}

const signature = ({ version: _, ...view }: RoomView) => JSON.stringify(view);

export type RoomStatus = 'loading' | 'join' | 'missing' | 'ready';

export function useRoom(code: string) {
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<RoomStatus>('loading');
  const [view, setView] = useState<RoomView | null>(null);
  const [offline, setOffline] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const latest = useRef<RoomView | null>(null);
  const changedAt = useRef(0);
  const wake = useRef<() => void>(() => {});

  const accept = useCallback((next: RoomView) => {
    const current = latest.current;
    // Resposta atrasada não pode desfazer uma mais nova.
    if (current && next.version < current.version) return;
    if (!current || signature(current) !== signature(next)) changedAt.current = Date.now();
    latest.current = next;
    setView(next);
    setStatus('ready');
  }, []);

  const drop = useCallback(
    (to: RoomStatus, message: string | null) => {
      local.remove(tokenKey(code));
      latest.current = null;
      setView(null);
      setToken(null);
      setNotice(message);
      setStatus(to);
    },
    [code],
  );

  useEffect(() => {
    const saved = local.get<string>(tokenKey(code));
    if (saved) setToken(saved);
    else setStatus('join');
  }, [code]);

  useEffect(() => {
    if (!token) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let running = false;

    const tick = async () => {
      clearTimeout(timer);
      if (stopped || running || document.hidden) return;
      running = true;
      try {
        const next = await call<RoomView>(`/api/rooms/${code}`, { token });
        if (stopped) return;
        accept(next);
        setOffline(false);
      } catch (error) {
        if (stopped) return;
        const { status: httpStatus } = error as ApiError;
        if (httpStatus === 401) return drop('join', 'Você saiu desta sala. Dá para entrar de novo.');
        if (httpStatus === 404) return drop('missing', null);
        setOffline(true);
      } finally {
        running = false;
      }
      clearTimeout(timer);
      timer = setTimeout(tick, pollDelay(latest.current, Date.now() - changedAt.current));
    };

    const reschedule = () => {
      clearTimeout(timer);
      timer = setTimeout(tick, pollDelay(latest.current, 0));
    };
    wake.current = reschedule;
    changedAt.current = Date.now();
    void tick();
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('online', tick);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('online', tick);
    };
  }, [token, code, accept, drop]);

  const act = useCallback(
    async (action: Action) => {
      if (!token) return;
      const next = await call<RoomView | { left: true }>(`/api/rooms/${code}/action`, { body: action, token });
      if ('left' in next) return drop('join', 'Você saiu da sala. Seus pontos ficam guardados: para voltar, entre com o mesmo nome.');
      accept(next);
      wake.current();
    },
    [token, code, accept, drop],
  );

  const join = useCallback(
    async (name: string) => {
      const session = await enterRoom(name, code);
      setNotice(null);
      setStatus('loading');
      setToken(session.token);
    },
    [code],
  );

  return { status, view, offline, notice, act, join };
}

/** Descartes e notas da rodada: ficam só neste aparelho. */
export function useRoundSheet(code: string, roundId: string) {
  const storageKey = `cara-a-cara:rodada:${code}`;
  type Sheet = { roundId: string; down: string[]; notes: string };
  const [sheet, setSheet] = useState<Sheet>(() => {
    const saved = local.get<Sheet>(storageKey);
    return saved?.roundId === roundId ? saved : { roundId, down: [], notes: '' };
  });
  useEffect(() => local.set(storageKey, sheet), [storageKey, sheet]);
  return {
    down: sheet.down,
    notes: sheet.notes,
    setNotes: (notes: string) => setSheet((s) => ({ ...s, notes })),
    toggle: (id: string) =>
      setSheet((s) => ({
        ...s,
        down: s.down.includes(id) ? s.down.filter((d) => d !== id) : [...s.down, id],
      })),
  };
}

/** Mantém a tela acesa durante a partida, quando o navegador deixa. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const request = async () => {
      if (document.hidden) return;
      try {
        lock = await navigator.wakeLock?.request('screen');
      } catch {}
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      document.removeEventListener('visibilitychange', request);
      void lock?.release().catch(() => {});
    };
  }, []);
}

const HOLD_MS = 450;

/** Toque curto faz uma coisa; segurar o dedo (ou botão direito do mouse) mostra quem é a pessoa. */
export function useHold<T>(onHold: (item: T) => void) {
  const press = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const held = useRef(false);
  const cancel = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };
  useEffect(() => cancel, []);

  return (item: T | null, onTap: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      cancel();
      held.current = false;
      if (item === null || e.button !== 0) return;
      const timer = setTimeout(() => {
        held.current = true;
        press.current = null;
        navigator.vibrate?.(20);
        onHold(item);
      }, HOLD_MS);
      press.current = { x: e.clientX, y: e.clientY, timer };
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) cancel();
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      // No toque, o próprio temporizador abre; aqui é só o mouse.
      if (item !== null && !press.current && !held.current) onHold(item);
    },
    onClick: (e: React.MouseEvent) => {
      // O clique que vem ao soltar o dedo não pode descartar a carta. detail 0 é teclado.
      if (held.current && e.detail > 0) held.current = false;
      else onTap();
    },
  });
}
