import { expect, it } from 'vitest';
import { photosFrom } from '@/scripts/wikipedia';

const person = (id: string, wiki: string) => ({ id, name: id, wiki });

it('segue redirecionamentos e deixa de fora quem não tem foto livre', () => {
  const photos = photosFrom(
    {
      query: {
        normalized: [{ from: 'faustão', to: 'Faustão' }],
        redirects: [{ from: 'Faustão', to: 'Fausto Silva' }],
        pages: [
          { title: 'Fausto Silva', thumbnail: { source: 'https://x/f.jpg?utm_source=api' }, pageimage: 'F & S.jpg' },
          { title: 'Sem Foto' },
        ],
      },
    },
    [person('a', 'faustão'), person('b', 'Sem Foto'), person('c', 'Nem Existe')],
  );
  expect(photos).toEqual({
    a: { src: 'https://x/f.jpg', credit: 'https://pt.wikipedia.org/wiki/Ficheiro%3AF%20%26%20S.jpg' },
  });
});
