import { joinRoom } from '@/lib/game/room';
import { codeOf, handle, readJson, type RoomContext } from '@/lib/server/http';
import { mutateRoom } from '@/lib/server/rooms';

export const POST = (request: Request, context: RoomContext) =>
  handle(async () => {
    const { name } = await readJson(request);
    const code = await codeOf(context);
    const { result } = await mutateRoom(code, (room) => joinRoom(room, name, Date.now()));
    return { code, token: result.token };
  });
