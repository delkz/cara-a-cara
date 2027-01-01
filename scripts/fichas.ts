// Confere com a Wikipédia quem está vivo e em que ano morreu: npm run fichas
import { mkdirSync } from 'node:fs';
import { FICHAS } from '../lib/people/fichas.ts';
import { ALL_PEOPLE } from '../lib/people/themes.ts';
import { CACHE, getPatiently, pagesByTitle, WIKI } from './wikipedia.ts';

mkdirSync(CACHE, { recursive: true });
const years = [...new Set(Object.values(FICHAS).map((f) => f[3]))].filter(Boolean);
// O filtro aceita 50 categorias por consulta. Os anos recentes pegam quem morreu depois da ficha.
const now = new Date().getFullYear();
const recent = Array.from({ length: 8 }, (_, i) => now - i);
const wanted = [...new Set([...recent, ...years])].map((y) => `Categoria:Mortos em ${y}`);
const groups = [['Categoria:Pessoas vivas', ...wanted.slice(0, 49)], wanted.slice(49)].filter((g) => g.length);

const found = new Map<string, string[]>();
const titles = ALL_PEOPLE.map((p) => p.wiki!);
for (let i = 0; i < titles.length; i += 50) {
  const batch = titles.slice(i, i + 50);
  for (const group of groups) {
    const search = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', redirects: '1', maxlag: '5',
      prop: 'categories', cllimit: '500', clcategories: group.join('|'), titles: batch.join('|'),
    });
    const reply = JSON.parse(await (await getPatiently(`${WIKI}/w/api.php?${search}`)).text());
    for (const [title, page] of pagesByTitle(reply, batch)) {
      const names = (page as { categories?: { title: string }[] }).categories?.map((c) => c.title.split(':')[1]) ?? [];
      found.set(title, [...(found.get(title) ?? []), ...names]);
    }
  }
  console.log(`${Math.min(i + 50, titles.length)} de ${titles.length}`);
}

let wrong = 0;
for (const p of ALL_PEOPLE) {
  const facts = FICHAS[p.photo!];
  const expected = !facts ? 'ficha' : facts[3] ? `Mortos em ${facts[3]}` : 'Pessoas vivas';
  const got = found.get(p.wiki!) ?? [];
  if (got.length === 1 && got[0] === expected) continue;
  wrong++;
  console.log(`${p.name}: ficha diz "${expected}", Wikipédia diz "${got.join(', ') || 'nada'}"`);
}
console.log(wrong ? `${wrong} para conferir.` : 'Todas as fichas batem.');
