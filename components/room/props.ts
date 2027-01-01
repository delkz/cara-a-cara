import type { Action, RoomView } from '@/lib/game/types';

/** O que toda parte da sala recebe. `run` devolve false se a jogada não valeu; o aviso já foi mostrado. */
export type RoomProps = { view: RoomView; run: (action: Action) => Promise<boolean>; busy: boolean };
