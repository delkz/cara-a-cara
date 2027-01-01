import { useCallback, useEffect, useRef, useState } from 'react';
import type { Action, RoomView } from '../game/types';
import { api, type ApiError } from './api';
import { enterRoom } from './enter-room';
import { pollDelay, sameScreen } from './polling';
import { saved } from './storage';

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
    latest.current = next;
    setStatus('ready');
    // Consulta sem novidade não redesenha a mesa.
    if (current && sameScreen(current, next)) return;
    changedAt.current = Date.now();
    setView(next);
  }, []);

  const drop = useCallback(
    (to: RoomStatus, message: string | null) => {
      if (to === 'missing') saved.forgetRoom(code);
      else saved.forgetToken(code);
      latest.current = null;
      setView(null);
      setToken(null);
      setNotice(message);
      setStatus(to);
    },
    [code],
  );

  useEffect(() => {
    const known = saved.token(code);
    if (known) setToken(known);
    else setStatus('join');
  }, [code]);

  useEffect(() => {
    if (!token) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let running = false;
    let failures = 0;

    const tick = async () => {
      clearTimeout(timer);
      if (stopped || running || document.hidden) return;
      running = true;
      try {
        const next = await api.view(code, token);
        if (stopped) return;
        failures = 0;
        accept(next);
        setOffline(false);
      } catch (error) {
        if (stopped) return;
        const { status: httpStatus } = error as ApiError;
        if (httpStatus === 401) return drop('join', 'Você saiu desta sala. Dá para entrar de novo.');
        if (httpStatus === 404) return drop('missing', null);
        failures += 1;
        setOffline(true);
      } finally {
        running = false;
      }
      clearTimeout(timer);
      timer = setTimeout(tick, pollDelay(latest.current, Date.now() - changedAt.current, failures));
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
      const next = await api.act(code, token, action);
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
