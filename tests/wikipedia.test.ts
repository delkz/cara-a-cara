import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import credits from '@/lib/people/creditos.json';
import { THEMES } from '@/lib/people/themes';
import { pagesByTitle, plainText } from '@/scripts/wikipedia';

it('segue redirecionamentos e deixa de fora o que não existe', () => {
  const page = { title: 'Fausto Silva', pageimage: 'f.jpg' };
  const found = pagesByTitle(
    {
      query: {
        normalized: [{ from: 'faustão', to: 'Faustão' }],
        redirects: [{ from: 'Faustão', to: 'Fausto Silva' }],
        pages: [page],
      },
    },
    ['faustão', 'Nem Existe'],
  );
  expect([...found]).toEqual([['faustão', page]]);
});

it('limpa o HTML do nome do autor', () => {
  expect(plainText('<a href="x">Ana &amp; Bia</a>\n<span>(foto)</span>')).toBe('Ana & Bia (foto)');
});

it('toda pessoa em jogo tem foto e crédito', () => {
  const people = THEMES.flatMap((t) => t.characters).filter((c) => !c.traits);
  const missing = people.filter((c) => !(c.photo! in credits) || !existsSync(`public/fotos/${c.photo}.webp`));
  expect(missing.map((c) => c.name)).toEqual([]);
  expect(people.length).toBeGreaterThan(100);
});
