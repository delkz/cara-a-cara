// Atualiza lib/photos.json com o endereço da foto de cada pessoa dos temas: npm run fotos
import { readFileSync, writeFileSync } from 'node:fs';
import { THEMES } from '../lib/themes.ts';
import { fetchPhotos, type Photos } from './wikipedia.ts';

const file = new URL('../lib/photos.json', import.meta.url);
const people = THEMES.flatMap((t) => t.characters).filter((c) => c.wiki);
const before = JSON.parse(readFileSync(file, 'utf8')) as Photos;
const found = await fetchPhotos(people);

const photos: Photos = {};
for (const { id, name } of people) {
  const photo = found[id] ?? before[id];
  if (photo) photos[id] = photo;
  else console.log(`Sem foto livre: ${name}`);
}
writeFileSync(file, `${JSON.stringify(photos, null, 2)}\n`);
console.log(`${Object.keys(photos).length} de ${people.length} com foto.`);
