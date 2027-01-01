/** Armazenamento que não quebra o jogo em aba anônima ou cheio. */
const storage = (area: () => Storage) => ({
  get<T>(key: string): T | null {
    try {
      const raw = area().getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  set(key: string, value: unknown) {
    try {
      area().setItem(key, JSON.stringify(value));
    } catch {}
  },
  remove(key: string) {
    try {
      area().removeItem(key);
    } catch {}
  },
});
const local = storage(() => localStorage);
const tab = storage(() => sessionStorage);

const NAME = 'cara-a-cara:nome';
const CURRENT = 'cara-a-cara:atual';
const tokenKey = (code: string) => `cara-a-cara:sala:${code}`;
const sheetKey = (code: string) => `cara-a-cara:rodada:${code}`;

/** Descartes e notas de uma rodada. `fixes`: respostas que a pessoa trocou à mão. */
export type Sheet = { roundId: string; down: string[]; notes: string; fixes?: Record<string, boolean> };

/** Tudo o que fica guardado neste aparelho. */
export const saved = {
  name: () => local.get<string>(NAME) ?? '',
  token: (code: string) => local.get<string>(tokenKey(code)),
  /** Sala aberta nesta aba. O endereço não traz o código, para não aparecer numa transmissão de tela. */
  current: () => tab.get<string>(CURRENT) ?? local.get<string>(CURRENT),
  setCurrent(code: string) {
    tab.set(CURRENT, code);
    local.set(CURRENT, code);
  },
  sheet: (code: string) => local.get<Sheet>(sheetKey(code)),
  setSession(code: string, token: string, name: string) {
    local.set(NAME, name.trim());
    local.set(tokenKey(code), token);
  },
  setSheet: (code: string, sheet: Sheet) => local.set(sheetKey(code), sheet),
  /** Saiu: a chave não vale mais, mas as notas servem se a pessoa voltar. */
  forgetToken: (code: string) => local.remove(tokenKey(code)),
  /** A sala fechou de vez. */
  forgetRoom(code: string) {
    local.remove(tokenKey(code));
    local.remove(sheetKey(code));
  },
};
