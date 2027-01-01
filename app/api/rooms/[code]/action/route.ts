import { applyAction, authenticate, normalizeCode, viewFor } from '@/lib/engine';
import { handle, readJson, tokenOf } from '@/lib/http';
import { mutateRoom } from '@/lib/store';
import type { Action } from '@/lib/types';

type Context = { params: Promise<{ code: string }> };

export const POST = (request: Request, { params }: Context) =>
  handle(async () => {
    const action = (await readJson(request)) as Action;
    const now = Date.now();
    const { room, result: me } = await mutateRoom(normalizeCode((await params).code), (room) => {
      const me = authenticate(room, tokenOf(request));
      me.lastSeen = now;
      applyAction(room, me, action, now);
      return me;
    });
    return action.type === 'leave' ? { closed: !room.players.length } : viewFor(room, me.id, now);
  });
