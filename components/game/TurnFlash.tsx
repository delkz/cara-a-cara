import { useEffect, useState } from 'react';

const FLASH_MS = 1600;

/** Faixa "Sua vez" que cruza a tela, com vibração, quando a vez chega. */
export function TurnFlash({ myTurn, turn }: { myTurn: boolean; turn: number | undefined }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!myTurn) return;
    navigator.vibrate?.(120);
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), FLASH_MS);
    return () => {
      clearTimeout(timer);
      setVisible(false);
    };
  }, [myTurn, turn]);
  return visible && <div className="your-turn" aria-hidden="true"><span>Sua vez</span></div>;
}
