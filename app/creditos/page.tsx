import type { Metadata } from 'next';
import credits from '@/lib/people/creditos.json';
import { getTheme } from '@/lib/people/themes';

export const metadata: Metadata = { title: 'Créditos das fotos · Cara a Cara' };

export default function Page() {
  const names = new Map(getTheme('conhecidos')!.characters.map((c) => [c.photo, c.name]));
  return (
    <main className="home credits-page">
      <h1 className="logo logo-small">Créditos das fotos</h1>
      <div className="panel stack">
        <p>As fotos vêm da Wikimedia Commons e foram recortadas e reduzidas para caber nas cartas. Cada uma segue a licença indicada.</p>
        <ul className="credits">
          {Object.entries(credits).map(([photo, { file, author, license }]) => (
            <li key={photo}>
              <img src={`/fotos/${photo}.webp`} alt="" loading="lazy" width={48} height={48} />
              <span>
                <a href={`https://pt.wikipedia.org/wiki/Ficheiro:${encodeURIComponent(file)}`} rel="noreferrer">{names.get(photo)}</a>
                <small>{author} · {license}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
