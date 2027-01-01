import { useEffect } from 'react';

/** Mantém a tela acesa durante a partida, quando o navegador deixa. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let stopped = false;
    const release = () => void lock?.release().catch(() => {});
    const request = async () => {
      if (document.hidden) return;
      try {
        lock = await navigator.wakeLock?.request('screen');
        // A partida pode ter acabado enquanto o navegador respondia.
        if (stopped) release();
      } catch {}
    };
    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', request);
      release();
    };
  }, []);
}
