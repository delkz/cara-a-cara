import { useEffect, useState } from 'react';
import { saved, type Sheet } from './storage';

/** Descartes e notas da rodada: ficam só neste aparelho. */
export function useRoundSheet(code: string, roundId: string) {
  const [sheet, setSheet] = useState<Sheet>(() => {
    const last = saved.sheet(code);
    return last?.roundId === roundId ? last : { roundId, down: [], notes: '' };
  });
  useEffect(() => saved.setSheet(code, sheet), [code, sheet]);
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
