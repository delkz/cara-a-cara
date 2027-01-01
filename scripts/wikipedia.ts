import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Character } from '../lib/themes.ts';

const WIKI = 'https://pt.wikipedia.org';

type Page = {
  title: string;
  pageimage?: string;
  description?: string;
  imageinfo?: { thumburl?: string; url: string; extmetadata?: Record<string, { value: string } | undefined> }[];
};
type WikiReply = {
  query?: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages?: Page[];
  };
};
export type WikiFile = { url: string; author: string; license: string };

/** Liga cada título pedido à página que veio, seguindo os redirecionamentos. */
export function pagesByTitle(reply: WikiReply, titles: string[]): Map<string, Page> {
  const { normalized = [], redirects = [], pages = [] } = reply.query ?? {};
  const renamed = new Map([...normalized, ...redirects].map((r) => [r.from, r.to]));
  const byTitle = new Map(pages.map((p) => [p.title, p]));
  const found = new Map<string, Page>();
  for (const asked of titles) {
    let title = asked;
    for (let hops = 0; renamed.has(title) && hops < 3; hops++) title = renamed.get(title)!;
    const page = byTitle.get(title);
    if (page) found.set(asked, page);
  }
  return found;
}

/** O campo de autor vem em HTML. */
export const plainText = (html: string) =>
  html
    .replace(/<(style|script)[^>]*>.*?<\/\1>/gs, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&(amp|quot|lt|gt|nbsp);/g, (_, n: string) => ({ amp: '&', quot: '"', lt: '<', gt: '>', nbsp: ' ' })[n]!)
    .replace(/\s+/g, ' ')
    .trim();

/** A Wikipédia limita acessos por IP e avisa quanto esperar. */
export async function getPatiently(url: string, tries = 200): Promise<Response> {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'cara-a-cara-game/0.1' },
    signal: AbortSignal.timeout(20_000),
  });
  if (response.status === 429 && tries > 1) {
    const seconds = Number(response.headers.get('retry-after')) || 15;
    if (seconds > 5) console.log(`A Wikipédia pediu para esperar ${seconds}s`);
    await new Promise((r) => setTimeout(r, seconds * 1000 + 500));
    return getPatiently(url, tries - 1);
  }
  if (!response.ok) throw new Error(`${response.status} em ${url.slice(0, 120)}`);
  return response;
}

/** Pasta para não repetir consultas e downloads se o comando for interrompido. */
export const CACHE = new URL('../node_modules/.cache/fotos/', import.meta.url).pathname;

/** A API aceita até 50 títulos por consulta. */
async function query(titles: string[], params: Record<string, string>): Promise<Map<string, Page>> {
  const all = new Map<string, Page>();
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const search = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', redirects: '1', titles: batch.join('|'), ...params,
    });
    const saved = `${CACHE}api-${createHash('sha1').update(String(search)).digest('hex')}.json`;
    if (!existsSync(saved)) writeFileSync(saved, await (await getPatiently(`${WIKI}/w/api.php?${search}`)).text());
    const reply = JSON.parse(readFileSync(saved, 'utf8')) as WikiReply;
    for (const [title, page] of pagesByTitle(reply, batch)) all.set(title, page);
    console.log(`Consultados ${Math.min(i + 50, titles.length)} de ${titles.length}`);
  }
  return all;
}

/** Foto principal do artigo (só de licença livre) e a frase que resume quem é, por pessoa. */
export async function findPeople(people: Character[]): Promise<Map<string, { file?: string; about?: string }>> {
  const pages = await query(people.map((p) => p.wiki!), {
    prop: 'pageimages|description', piprop: 'name', pilicense: 'free', pilimit: '50',
  });
  return new Map(
    people.map((p) => {
      const page = pages.get(p.wiki!);
      return [p.photo!, { file: page?.pageimage?.replaceAll('_', ' '), about: page?.description }];
    }),
  );
}

/** Endereço com 500 px de largura, autor e licença de cada arquivo. */
export async function describeFiles(files: string[]): Promise<Map<string, WikiFile>> {
  const pages = await query(files.map((f) => `Ficheiro:${f}`), {
    prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '500',
    iiextmetadatafilter: 'Artist|LicenseShortName', iiextmetadatalanguage: 'pt',
  });
  return new Map(
    files.flatMap((file) => {
      const info = pages.get(`Ficheiro:${file}`)?.imageinfo?.[0];
      if (!info) return [];
      const text = (key: string) => plainText(info.extmetadata?.[key]?.value ?? '');
      return [[file, {
        url: (info.thumburl ?? info.url).split('?')[0],
        author: text('Artist').slice(0, 120) || 'Autor na página do arquivo',
        license: text('LicenseShortName') || 'Licença na página do arquivo',
      }] as const];
    }),
  );
}
