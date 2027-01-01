import type { Character } from './themes';

export type Photos = Record<string, { src: string; credit: string }>;

const WIKI = 'https://pt.wikipedia.org';

type WikiReply = {
  query?: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages?: { title: string; thumbnail?: { source: string }; pageimage?: string }[];
  };
};

export function photosFrom(reply: WikiReply, characters: Character[]): Photos {
  const { normalized = [], redirects = [], pages = [] } = reply.query ?? {};
  const renamed = new Map([...normalized, ...redirects].map((r) => [r.from, r.to]));
  const byTitle = new Map(pages.map((p) => [p.title, p]));
  const photos: Photos = {};
  for (const c of characters) {
    let title = c.wiki!;
    for (let hops = 0; renamed.has(title) && hops < 3; hops++) title = renamed.get(title)!;
    const page = byTitle.get(title);
    if (!page?.thumbnail || !page.pageimage) continue;
    photos[c.id] = {
      src: page.thumbnail.source,
      credit: `${WIKI}/wiki/${encodeURIComponent(`Ficheiro:${page.pageimage}`)}`,
    };
  }
  return photos;
}

/**
 * Foto principal do artigo de cada pessoa, até 50 títulos por consulta.
 * Roda no celular de cada jogador: a Wikipédia limita acessos por IP, e um servidor
 * na nuvem, com IP compartilhado, esbarra nesse limite.
 */
export async function fetchPhotos(characters: Character[]): Promise<Photos> {
  const photos: Photos = {};
  for (let i = 0; i < characters.length; i += 50) {
    const batch = characters.slice(i, i + 50);
    const query = new URLSearchParams({
      action: 'query',
      origin: '*',
      format: 'json',
      formatversion: '2',
      redirects: '1',
      prop: 'pageimages',
      piprop: 'thumbnail|name',
      pilicense: 'free',
      pithumbsize: '330',
      pilimit: '50',
      titles: batch.map((c) => c.wiki).join('|'),
    });
    const response = await fetch(`${WIKI}/w/api.php?${query}`, {
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error(`Wikipédia respondeu ${response.status}`);
    Object.assign(photos, photosFrom(await response.json(), batch));
  }
  return photos;
}
