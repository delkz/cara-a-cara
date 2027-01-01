import type { Theme } from '../people/themes';

export type Verb = 'Sou' | 'Estou';
/** `note` é como a resposta aparece nas notas: "homem SIM". */
export type Question = { id: string; verb: Verb; group: string; note: string };

const list = (verb: Verb, group: string, options: Record<string, string>): Question[] =>
  Object.entries(options).map(([id, note]) => ({ id, verb, group, note }));

const PERSON = list('Sou', 'Pessoa', { homem: 'homem', mulher: 'mulher' });

/** Famosos: dá para perguntar da vida e da foto. */
const FAMOUS: Question[] = [
  ...PERSON,
  ...list('Sou', 'De onde', {
    brasil: 'do Brasil', eua: 'dos Estados Unidos', latina: 'de outro país da América Latina', europa: 'da Europa',
  }),
  ...list('Sou', 'O que faço', {
    ator: 'ator ou atriz', cantor: 'cantor ou cantora', tv: 'da TV', humorista: 'humorista', politica: 'da política',
    atleta: 'atleta', futebol: 'do futebol', piloto: 'piloto', jornalista: 'jornalista', escritor: 'escritor ou escritora',
    empresario: 'empresário ou empresária', modelo: 'modelo', cientista: 'cientista ou inventor', realeza: 'da realeza',
    internet: 'da internet',
  }),
  ...list('Sou', 'Aparência', {
    careca: 'careca', loiro: 'loiro ou loira', comprido: 'de cabelo comprido', barba: 'de barba', bigode: 'de bigode',
  }),
  ...list('Estou', 'Vida', { vivo: 'vivo', morto: 'morto' }),
  ...list('Estou', 'Na foto', { oculos: 'de óculos', chapeu: 'de chapéu ou boné', brinco: 'de brinco', sorrindo: 'sorrindo' }),
];

const DRAWN: Question[] = [
  ...PERSON,
  ...list('Sou', 'Aparência', {
    careca: 'careca', loiro: 'loiro ou loira', ruivo: 'ruivo ou ruiva', branco: 'de cabelo branco', preto: 'de cabelo preto',
    comprido: 'de cabelo comprido', cacheado: 'de cabelo cacheado', barba: 'de barba', bigode: 'de bigode', sardas: 'de sardas',
  }),
  ...list('Estou', 'No desenho', { oculos: 'de óculos', chapeu: 'de chapéu ou boné', brinco: 'de brinco', batom: 'de batom' }),
];

export const questionsFor = (themeId: Theme['id']) => (themeId === 'turma' ? DRAWN : FAMOUS);
export const findQuestion = (themeId: Theme['id'], id: string) => questionsFor(themeId).find((q) => q.id === id);
export const questionText = (q: Question) => `${q.verb} ${q.note}?`;

/** O que a maioria respondeu; null no empate. */
export function verdict(answers: Record<string, boolean>): boolean | null {
  const yes = Object.values(answers).filter(Boolean).length;
  const no = Object.values(answers).length - yes;
  return yes === no ? null : yes > no;
}
