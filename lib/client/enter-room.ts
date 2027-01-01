import { api } from './api';
import { saved } from './storage';

/** Cria uma sala ou, com `code`, entra numa que já existe, e guarda a chave neste aparelho. */
export async function enterRoom(name: string, code?: string) {
  const session = await (code ? api.join(code, name) : api.create(name));
  saved.setSession(session.code, session.token, name);
  return session;
}
