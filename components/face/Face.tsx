import { useState } from 'react';
import type { Character } from '@/lib/people/themes';
import { DrawnFace } from './DrawnFace';

const NAME_BG = ['#FFDCC7', '#CFE6FF', '#CDEFD9', '#E2D9FF', '#FFF0AE'];

export function Face({ character }: { character: Character }) {
  if (character.traits) return <DrawnFace traits={character.traits} />;
  return <PhotoFace character={character} />;
}

/** As iniciais ficam por baixo enquanto a foto carrega, ou se ela falhar. */
function PhotoFace({ character }: { character: Character }) {
  const [failed, setFailed] = useState(false);
  const words = character.name.split(' ').filter((w) => w.length > 2);
  const initials = (words.length > 1 ? words[0][0] + words.at(-1)![0] : character.name.slice(0, 2)).toUpperCase();
  const tone = [...character.id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % NAME_BG.length;
  return (
    <span className="face face-initials" style={{ background: NAME_BG[tone] }} aria-hidden="true">
      {initials}
      {character.photo && !failed && <img src={`/fotos/${character.photo}.webp`} alt="" decoding="async" onError={() => setFailed(true)} />}
    </span>
  );
}
