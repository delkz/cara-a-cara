import { useEffect, useRef } from 'react';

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
