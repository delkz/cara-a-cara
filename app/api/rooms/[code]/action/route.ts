import { applyAction, parseAction } from '@/lib/game/actions';
import { authenticate } from '@/lib/game/room';
import { viewFor } from '@/lib/game/view';
import { codeOf, handle, readJson, tokenOf, type RoomContext } from '@/lib/server/http';
import { mutateRoom } from '@/lib/server/rooms';

export const POST = (request: Request, context: RoomContext) =>
  handle(async () => {
    const action = parseAction(await readJson(request));
    const now = Date.now();
    const { room, result: me } = await mutateRoom(await codeOf(context), (room) => {
      const me = authenticate(room, tokenOf(request));
      me.lastSeen = now;
      applyAction(room, me, action, now);
      return me;
    });
    return action.type === 'leave' ? { left: true } : viewFor(room, me.id, now);
  });
