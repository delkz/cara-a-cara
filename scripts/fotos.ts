// Baixa da Wikipédia a foto de quem ainda não tem: npm run fotos
// Para refazer algumas: npm run fotos -- lula pele
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { ALL_PEOPLE } from '../lib/themes.ts';
import { CACHE, describeFiles, findPeople, getPatiently } from './wikipedia.ts';

/** Ajuste à mão: outro arquivo da Wikimedia ou o quadrado do rosto [x, y, lado], em fração da largura. */
type Tweak = { file?: string; crop?: [number, number, number] };
type Credit = { file: string; author: string; license: string };

const at = (path: string) => new URL(`../${path}`, import.meta.url).pathname;
const readJson = <T>(path: string): Record<string, T> => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {});
const creditsPath = at('lib/creditos.json');
const aboutPath = at('lib/descricoes.json');
const out = at('public/fotos');
mkdirSync(CACHE, { recursive: true });
mkdirSync(out, { recursive: true });

const tweaks = readJson<Tweak>(at('scripts/ajustes.json'));
const credits = readJson<Credit>(creditsPath);
const about = readJson<{ about?: string }>(aboutPath);
const people = ALL_PEOPLE;
const asked = process.argv.slice(2);
const todo = people.filter((p) =>
  asked.length ? asked.includes(p.photo!) : !credits[p.photo!] || !existsSync(`${out}/${p.photo!}.webp`),
);

const files = new Map<string, string>();
for (const [photo, found] of await findPeople(people)) {
  const file = tweaks[photo]?.file ?? found.file;
  if (file) files.set(photo, file);
  about[photo] = { about: found.about };
}
const details = await describeFiles([...new Set(files.values())]);

async function make(id: string) {
  const file = files.get(id);
  const info = file && details.get(file);
  if (!info) return console.log(`Sem foto livre: ${id}`);
  const original = `${CACHE}${encodeURIComponent(file).slice(0, 180)}`;
  if (!existsSync(original)) {
    writeFileSync(original, Buffer.from(await (await getPatiently(info.url)).arrayBuffer()));
  }
  const { width, height } = await sharp(original).metadata();
  // Sem ajuste: o maior quadrado possível, puxado para cima, onde o rosto costuma estar.
  const side = Math.min(width, height);
  const [x, y, size] = tweaks[id]?.crop?.map((n) => Math.round(n * width))
    ?? [Math.round((width - side) / 2), Math.round((height - side) * 0.15), side];
  const left = Math.max(0, Math.min(x, width - 1));
  const top = Math.max(0, Math.min(y, height - 1));
  await sharp(original)
    .extract({ left, top, width: Math.min(size, width - left), height: Math.min(size, height - top) })
    .resize(320, 320, { fit: 'cover' })
    .webp({ quality: 70 })
    .toFile(`${out}/${id}.webp`);
  credits[id] = { file, author: info.author, license: info.license };
  // Se o comando for interrompido, o que já baixou vale.
  if (Object.keys(credits).length % 10 === 0) saveAll();
}

/** Grava só quem ainda está nos temas, na ordem deles. */
function save(path: string, data: Record<string, unknown>) {
  const kept = people.filter((p) => data[p.photo!]).map((p) => [p.photo!, data[p.photo!]]);
  writeFileSync(path, `${JSON.stringify(Object.fromEntries(kept), null, 2)}\n`);
  return kept.length;
}
/** descricoes.json diz ao jogo quem tem foto; a frase pode faltar. */
function saveAll() {
  save(aboutPath, Object.fromEntries(Object.keys(credits).map((photo) => [photo, { about: about[photo]?.about }])));
  return save(creditsPath, credits);
}

const queue = todo.map((p) => p.photo!);
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      await make(id).catch((e: Error) => console.log(`Falhou ${id}: ${e.message}`));
    }
  }),
);

for (const name of readdirSync(out)) if (!people.some((p) => `${p.photo}.webp` === name)) rmSync(`${out}/${name}`);
console.log(`${saveAll()} de ${people.length} com foto.`);
