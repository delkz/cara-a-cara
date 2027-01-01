import { fetchPhotos } from '@/lib/photos';
import { getTheme } from '@/lib/themes';

type Context = { params: Promise<{ theme: string }> };

export async function GET(_: Request, { params }: Context) {
  const characters = getTheme((await params).theme)?.characters.filter((c) => c.wiki);
  if (!characters?.length) return Response.json({ error: 'Esse tema não tem fotos.' }, { status: 404 });
  try {
    // Um dia em cache na borda: a Wikipédia é consultada uma vez, não a cada partida.
    return Response.json(await fetchPhotos(characters), {
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' },
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'A Wikipédia não respondeu.' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
