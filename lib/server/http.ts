import { GameError } from '../game/errors';
import { normalizeCode } from '../game/rules';

export type RoomContext = { params: Promise<{ code: string }> };
export const codeOf = async ({ params }: RoomContext) => normalizeCode((await params).code);

export async function handle(run: () => Promise<unknown>) {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    return Response.json(await run(), { headers });
  } catch (error) {
    if (error instanceof GameError) {
      return Response.json({ error: error.message }, { status: error.status, headers });
    }
    console.error(error);
    return Response.json({ error: 'Algo deu errado no servidor. Tente de novo.' }, { status: 500, headers });
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') throw new GameError('Pedido inválido.');
  return body as Record<string, unknown>;
}

export const tokenOf = (request: Request) => request.headers.get('x-player-token');
