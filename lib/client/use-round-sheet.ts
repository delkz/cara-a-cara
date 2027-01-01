import { useEffect, useState } from 'react';
import { saved, type Sheet } from './storage';

const toggled = (list: string[], id: string) => (list.includes(id) ? list.filter((other) => other !== id) : [...list, id]);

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
    fixes: sheet.fixes ?? {},
    fix: (questionId: string, yes: boolean) => setSheet((s) => ({ ...s, fixes: { ...s.fixes, [questionId]: yes } })),
    setNotes: (notes: string) => setSheet((s) => ({ ...s, notes })),
    toggle: (id: string) => setSheet((s) => ({ ...s, down: toggled(s.down, id) })),
  };
}
