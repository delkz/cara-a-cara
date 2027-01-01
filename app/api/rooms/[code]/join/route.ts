import { joinRoom, normalizeCode } from '@/lib/engine';
import { handle, readJson } from '@/lib/http';
import { mutateRoom } from '@/lib/store';

type Context = { params: Promise<{ code: string }> };

export const POST = (request: Request, { params }: Context) =>
  handle(async () => {
    const { name } = await readJson(request);
    const code = normalizeCode((await params).code);
    const { result } = await mutateRoom(code, (room) => joinRoom(room, name, Date.now()));
    return { code, token: result.token };
  });
