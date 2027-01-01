'use client';

import { useEffect, useRef, useState } from 'react';
import { usePhotos } from '@/lib/client';
import type { Character, Traits } from '@/lib/themes';

const CAP = 'M25 53C20 20 80 20 75 53C73 42 66 36 50 36S27 42 25 53Z';

function HairBack({ hair, hairColor: c }: Traits) {
  switch (hair) {
    case 'longo':
      return <path d="M22 50C17 12 83 12 78 50L83 86Q50 96 17 86Z" fill={c} />;
    case 'franja':
      return <path d="M22 50C17 14 83 14 78 50V72Q50 80 22 72Z" fill={c} />;
    case 'black':
      return <circle cx="50" cy="40" r="35" fill={c} />;
    case 'cacheado':
      return (
        <g fill={c}>
          {[[24, 62], [20, 50], [22, 37], [31, 26], [43, 20], [57, 20], [69, 26], [78, 37], [80, 50], [76, 62]].map(
            ([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="10" />,
          )}
        </g>
      );
    case 'coque':
      return <circle cx="50" cy="21" r="11" fill={c} />;
    case 'rabo':
      return <path d="M70 26C92 24 96 50 86 74C80 66 84 48 70 42Z" fill={c} />;
    case 'moicano':
      return <path d="M41 34L38 8L46 14L50 3L55 14L62 8L59 34Z" fill={c} />;
    default:
      return null;
  }
}

function HairFront({ hair, hairColor: c }: Traits) {
  switch (hair) {
    case 'careca':
    case 'moicano':
      return null;
    case 'calvo':
      return (
        <g fill={c}>
          <path d="M26 58C20 50 22 38 30 34C29 42 29 50 28 58Z" />
          <path d="M74 58C80 50 78 38 70 34C71 42 71 50 72 58Z" />
        </g>
      );
    case 'franja':
      return <path d="M24 50C20 20 80 20 76 50Q50 42 24 50Z" fill={c} />;
    case 'longo':
      return <path d="M25 56C20 20 80 20 75 56C73 44 62 40 54 30C48 40 29 42 25 56Z" fill={c} />;
    case 'black':
      return <path d="M27 48C26 28 74 28 73 48Q50 32 27 48Z" fill={c} />;
    case 'cacheado':
      return (
        <g fill={c}>
          {[[32, 36], [41, 31], [50, 29], [59, 31], [68, 36]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="7.5" />
          ))}
        </g>
      );
    default:
      return <path d={CAP} fill={c} />;
  }
}

function Hat({ hat, hatColor: c = '#E5382C' }: Traits) {
  if (hat === 'bone') {
    return (
      <g>
        <path d="M24 38C24 10 76 10 76 38Z" fill={c} />
        <path d="M22 36H78Q90 38 88 43Q60 37 22 41Z" fill={c} />
        <path d="M22 36H78Q90 38 88 43Q60 37 22 41Z" fill="#000" opacity=".22" />
      </g>
    );
  }
  if (hat === 'palha') {
    return (
      <g>
        <path d="M31 35C31 8 69 8 69 35Z" fill={c} />
        <path d="M31 28H69V35H31Z" fill="#8A3B1E" />
        <ellipse cx="50" cy="36" rx="39" ry="6" fill={c} />
      </g>
    );
  }
  return (
    <g>
      <path d="M25 38C24 8 76 8 75 38Z" fill={c} />
      <rect x="22" y="32" width="56" height="10" rx="5" fill={c} />
      <rect x="22" y="32" width="56" height="10" rx="5" fill="#fff" opacity=".35" />
      <circle cx="50" cy="12" r="6" fill="#fff" />
    </g>
  );
}

function Drawn({ traits: t }: { traits: Traits }) {
  const line = '#2B1A14';
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" style={{ background: t.bg }}>
      <HairBack {...t} />
      <path d="M12 104C12 86 32 82 50 82S88 86 88 104Z" fill={t.shirt} />
      <path d="M42 72H58V84Q50 92 42 84Z" fill={t.skin} />
      <path d="M42 76Q50 84 58 76V81Q50 88 42 81Z" fill="#000" opacity=".14" />
      <circle cx="26" cy="56" r="5.5" fill={t.skin} />
      <circle cx="74" cy="56" r="5.5" fill={t.skin} />
      <path d="M26 50C26 26 74 26 74 50C74 70 64 82 50 82S26 70 26 50Z" fill={t.skin} />
      {t.beard && (
        <path d="M26 54C27 74 36 87 50 87S73 74 74 54C70 62 64 65 50 65S30 62 26 54Z" fill={t.hairColor} />
      )}
      <HairFront {...t} />
      <g stroke={t.hair === 'careca' || t.hair === 'moicano' ? line : t.hairColor} strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M35 46.5Q40 43.5 44 46" />
        <path d="M56 46Q60 43.5 65 46.5" />
      </g>
      {[40, 60].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="53" rx="4.6" ry="4.2" fill="#fff" />
          <circle cx={x} cy="53" r="2.9" fill={t.eyes ?? '#3A2014'} />
          <circle cx={x} cy="53" r="1.3" fill="#111" />
        </g>
      ))}
      {t.freckles && (
        <g fill="#B5562B" opacity=".75">
          {[[32, 60], [36, 62], [33, 64], [68, 60], [64, 62], [67, 64]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" />
          ))}
        </g>
      )}
      {t.bigNose ? (
        <path d="M46 54Q42 66 50 66.5T54 54Z" fill="#000" opacity=".2" />
      ) : (
        <path d="M47 62Q50 64.5 53 62" stroke="#000" opacity=".4" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
      {t.lips ? (
        <path d="M42 71Q46 68.5 50 70Q54 68.5 58 71Q50 78 42 71Z" fill="#C8233A" />
      ) : (
        <path d="M43 71Q50 76.5 57 71" stroke={t.beard ? '#fff' : line} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      )}
      {t.moustache && <path d="M50 65.5C44 63 38 66 35 71C42 72 47 71 50 69C53 71 58 72 65 71C62 66 56 63 50 65.5Z" fill={t.hairColor} />}
      {t.glasses && (
        <g fill={t.glasses === 'sol' ? '#15151C' : 'rgba(255,255,255,.28)'} stroke="#15151C" strokeWidth="2.2">
          <circle cx="39.5" cy="53" r="8.3" />
          <circle cx="60.5" cy="53" r="8.3" />
          <path d="M47.8 52Q50 50 52.2 52M31 52L26 50M69 52L74 50" fill="none" />
        </g>
      )}
      {t.hat && <Hat {...t} />}
      {t.earrings && (
        <g fill="#FFC928" stroke="#B57F00" strokeWidth=".8">
          <circle cx="25" cy="64" r="3" />
          <circle cx="75" cy="64" r="3" />
        </g>
      )}
    </svg>
  );
}

const NAME_BG = ['#FFDCC7', '#CFE6FF', '#CDEFD9', '#E2D9FF', '#FFF0AE'];

export function Face({ character }: { character: Character }) {
  if (character.traits) return <span className="face"><Drawn traits={character.traits} /></span>;
  return <PhotoFace character={character} />;
}

const RETRY_MS = [2_000, 6_000, 15_000, 30_000];

/** Foto da Wikipédia; enquanto não chega, ou se faltar, mostra as iniciais. */
function PhotoFace({ character }: { character: Character }) {
  const src = usePhotos(character.themeId)?.[character.id]?.src;
  const [attempt, setAttempt] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Vários celulares no mesmo Wi-Fi pedem tudo de uma vez e a Wikipédia recusa uma parte.
  const retry = () => {
    setWaiting(true);
    if (attempt >= RETRY_MS.length) return;
    timer.current = setTimeout(() => {
      setAttempt(attempt + 1);
      setWaiting(false);
    }, RETRY_MS[attempt] * (1 + Math.random()));
  };
  const words = character.name.split(' ').filter((w) => w.length > 2);
  const initials = (words.length > 1 ? words[0][0] + words.at(-1)![0] : character.name.slice(0, 2)).toUpperCase();
  const tone = [...character.id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % NAME_BG.length;
  return (
    <span className="face face-initials" style={{ background: NAME_BG[tone] }} aria-hidden="true">
      {initials}
      {src && !waiting && <img key={attempt} src={src} alt="" decoding="async" onError={retry} />}
    </span>
  );
}
