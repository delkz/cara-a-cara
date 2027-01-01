import { THEMES } from '@/lib/people/themes';
import { Face } from '../face/Face';
import type { RoomProps } from './props';

export function ThemePicker({ view, run, busy }: RoomProps) {
  return (
    <fieldset className="themes" disabled={busy}>
      <legend>Tema</legend>
      {THEMES.map((t) => (
        <label key={t.id} className="theme">
          <input type="radio" name="theme" checked={view.themeId === t.id} onChange={() => run({ type: 'theme', themeId: t.id })} />
          <span className="theme-faces">{t.characters.slice(0, 3).map((c) => <Face key={c.id} character={c} />)}</span>
          <span><strong>{t.name}</strong><small>{t.hint}</small></span>
        </label>
      ))}
    </fieldset>
  );
}
