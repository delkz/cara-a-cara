import { authenticate } from '@/lib/game/room';
import { viewFor } from '@/lib/game/view';
import { codeOf, handle, tokenOf, type RoomContext } from '@/lib/server/http';
import { loadRoom, refreshRoom } from '@/lib/server/rooms';

export const GET = (request: Request, context: RoomContext) =>
  handle(async () => {
    const room = await loadRoom(await codeOf(context));
    const me = authenticate(room, tokenOf(request));
    const now = Date.now();
    await refreshRoom(room, me, now);
    return viewFor(room, me.id, now);
  });
