import { authenticate, normalizeCode, SEEN_EVERY_MS, viewFor } from '@/lib/engine';
import { handle, tokenOf } from '@/lib/http';
import { getStore, loadRoom } from '@/lib/store';

type Context = { params: Promise<{ code: string }> };

export const GET = (request: Request, { params }: Context) =>
  handle(async () => {
    const room = await loadRoom(normalizeCode((await params).code));
    const me = authenticate(room, tokenOf(request));
    const now = Date.now();
    if (now - me.lastSeen > SEEN_EVERY_MS) {
      const expected = room.version;
      me.lastSeen = now;
      room.activeAt ??= now;
      room.version += 1;
      // Se outro jogador gravou antes, a próxima consulta tenta de novo.
      if (!(await getStore().replace(room, expected))) room.version = expected;
    }
    return viewFor(room, me.id, now);
  });
