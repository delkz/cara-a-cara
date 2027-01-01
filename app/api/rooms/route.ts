import { GameError } from '@/lib/game/errors';
import { createRoom } from '@/lib/game/room';
import { THEMES } from '@/lib/people/themes';
import { handle, readJson } from '@/lib/server/http';
import { getStore } from '@/lib/server/store';

export const POST = (request: Request) =>
  handle(async () => {
    const { name } = await readJson(request);
    for (let attempt = 0; attempt < 5; attempt++) {
      const { room, player } = createRoom(name, THEMES[0].id, Date.now());
      if (await getStore().create(room)) return { code: room.code, token: player.token };
    }
    throw new GameError('Não deu para criar a sala. Tente de novo.', 503);
  });
