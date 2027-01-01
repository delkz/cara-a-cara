import photos from './photos.json' with { type: 'json' };

export type HairStyle =
  | 'curto' | 'longo' | 'cacheado' | 'black' | 'careca' | 'calvo'
  | 'coque' | 'rabo' | 'franja' | 'moicano';

export type Traits = {
  skin: string;
  hair: HairStyle;
  hairColor: string;
  eyes?: string;
  glasses?: 'grau' | 'sol';
  beard?: boolean;
  moustache?: boolean;
  hat?: 'bone' | 'palha' | 'gorro';
  hatColor?: string;
  earrings?: boolean;
  freckles?: boolean;
  lips?: boolean;
  bigNose?: boolean;
  shirt: string;
  bg: string;
};

export type Character = {
  id: string;
  name: string;
  /** Rosto desenhado. Sem ele, a foto vem do artigo `wiki` na Wikipédia em português. */
  traits?: Traits;
  wiki?: string;
};
export type Theme = { id: string; name: string; hint: string; characters: Character[] };

const SKIN = { a: '#FAD9BF', b: '#EDB98A', c: '#C98A5B', d: '#96592F', e: '#643A20' };
const HAIR = { preto: '#1E1A1D', castanho: '#6B3B1F', loiro: '#F0BB3C', ruivo: '#D2541B', branco: '#DADDE3' };
const BG = { ceu: '#CFE6FF', menta: '#CDEFD9', pessego: '#FFDCC7', lilas: '#E2D9FF', limao: '#FFF0AE' };
const SHIRT = { vermelho: '#E5382C', azul: '#2350D8', verde: '#1F9D61', amarelo: '#FFC928', roxo: '#7B4BD1', branco: '#FFFFFF' };

const classic: [string, Traits][] = [
  ['Alice', { skin: SKIN.a, hair: 'longo', hairColor: HAIR.loiro, eyes: '#2E7DD7', lips: true, shirt: SHIRT.vermelho, bg: BG.ceu }],
  ['Bento', { skin: SKIN.d, hair: 'curto', hairColor: HAIR.preto, beard: true, shirt: SHIRT.amarelo, bg: BG.menta }],
  ['Caio', { skin: SKIN.b, hair: 'curto', hairColor: HAIR.castanho, hat: 'bone', hatColor: '#E5382C', shirt: SHIRT.azul, bg: BG.limao }],
  ['Dandara', { skin: SKIN.e, hair: 'black', hairColor: HAIR.preto, earrings: true, lips: true, shirt: SHIRT.amarelo, bg: BG.pessego }],
  ['Elisa', { skin: SKIN.a, hair: 'franja', hairColor: HAIR.ruivo, freckles: true, eyes: '#2F9E5B', shirt: SHIRT.verde, bg: BG.lilas }],
  ['Fábio', { skin: SKIN.c, hair: 'careca', hairColor: HAIR.preto, beard: true, glasses: 'grau', shirt: SHIRT.branco, bg: BG.ceu }],
  ['Gabi', { skin: SKIN.c, hair: 'cacheado', hairColor: HAIR.castanho, glasses: 'grau', lips: true, shirt: SHIRT.roxo, bg: BG.limao }],
  ['Heitor', { skin: SKIN.a, hair: 'calvo', hairColor: HAIR.branco, moustache: true, bigNose: true, shirt: SHIRT.azul, bg: BG.menta }],
  ['Iara', { skin: SKIN.c, hair: 'longo', hairColor: HAIR.preto, earrings: true, shirt: SHIRT.verde, bg: BG.pessego }],
  ['Jonas', { skin: SKIN.a, hair: 'curto', hairColor: HAIR.ruivo, beard: true, freckles: true, shirt: SHIRT.vermelho, bg: BG.lilas }],
  ['Karina', { skin: SKIN.b, hair: 'rabo', hairColor: HAIR.castanho, earrings: true, lips: true, shirt: SHIRT.azul, bg: BG.menta }],
  ['Lúcio', { skin: SKIN.e, hair: 'calvo', hairColor: HAIR.branco, glasses: 'grau', beard: true, shirt: SHIRT.roxo, bg: BG.limao }],
  ['Marina', { skin: SKIN.a, hair: 'coque', hairColor: HAIR.loiro, glasses: 'grau', eyes: '#2E7DD7', shirt: SHIRT.branco, bg: BG.pessego }],
  ['Nando', { skin: SKIN.b, hair: 'moicano', hairColor: '#1F9D61', earrings: true, shirt: '#2A2A33', bg: BG.ceu }],
  ['Olívia', { skin: SKIN.a, hair: 'coque', hairColor: HAIR.branco, earrings: true, lips: true, bigNose: true, shirt: SHIRT.roxo, bg: BG.menta }],
  ['Paulo', { skin: SKIN.c, hair: 'curto', hairColor: HAIR.preto, moustache: true, hat: 'palha', hatColor: '#E9BE62', shirt: SHIRT.vermelho, bg: BG.ceu }],
  ['Quitéria', { skin: SKIN.d, hair: 'cacheado', hairColor: HAIR.branco, lips: true, shirt: SHIRT.verde, bg: BG.lilas }],
  ['Renato', { skin: SKIN.b, hair: 'curto', hairColor: HAIR.loiro, glasses: 'sol', shirt: SHIRT.amarelo, bg: BG.pessego }],
  ['Sofia', { skin: SKIN.b, hair: 'franja', hairColor: HAIR.preto, lips: true, glasses: 'sol', shirt: SHIRT.vermelho, bg: BG.limao }],
  ['Tadeu', { skin: SKIN.d, hair: 'careca', hairColor: HAIR.preto, moustache: true, earrings: true, shirt: SHIRT.verde, bg: BG.lilas }],
  ['Úrsula', { skin: SKIN.a, hair: 'longo', hairColor: HAIR.ruivo, hat: 'gorro', hatColor: '#2350D8', freckles: true, shirt: SHIRT.amarelo, bg: BG.menta }],
  ['Vicente', { skin: SKIN.b, hair: 'cacheado', hairColor: HAIR.preto, moustache: true, bigNose: true, shirt: SHIRT.azul, bg: BG.pessego }],
  ['Yasmin', { skin: SKIN.d, hair: 'rabo', hairColor: HAIR.preto, hat: 'bone', hatColor: '#FFC928', lips: true, shirt: SHIRT.roxo, bg: BG.ceu }],
  ['Zeca', { skin: SKIN.e, hair: 'curto', hairColor: HAIR.preto, hat: 'gorro', hatColor: '#E5382C', beard: true, shirt: SHIRT.branco, bg: BG.limao }],
];

/** Gente que mãe e avó reconhecem. Nome no jogo, ou [nome no jogo, título do artigo] quando diferem. */
const conhecidos: (string | [string, string])[] = [
  ['Lula', 'Luiz Inácio Lula da Silva'], ['Bolsonaro', 'Jair Bolsonaro'], ['Dilma', 'Dilma Rousseff'],
  ['Trump', 'Donald Trump'], ['Putin', 'Vladimir Putin'], ['Obama', 'Barack Obama'],
  'Papa Francisco', ['Rainha Elizabeth', 'Isabel II do Reino Unido'], ['Princesa Diana', 'Diana, Princesa de Gales'],
  ['Messi', 'Lionel Messi'], 'Neymar', 'Cristiano Ronaldo', 'Pelé', ['Ronaldo Fenômeno', 'Ronaldo Nazário'], 'Ayrton Senna',
  'Bad Bunny', 'Shakira', 'Rihanna', 'Beyoncé', 'Madonna', 'Michael Jackson', 'Lady Gaga', 'Elvis Presley',
  'Silvio Santos', 'Faustão', 'Luciano Huck', 'Xuxa', 'Ana Maria Braga', 'Hebe Camargo', ['Gugu', 'Gugu Liberato'],
  ['Ratinho', 'Ratinho (apresentador)'], ['Angélica', 'Angélica (apresentadora)'], ['Eliana', 'Eliana (apresentadora)'],
  'Rodrigo Faro', 'William Bonner', 'Fátima Bernardes', ['Padre Marcelo', 'Marcelo Rossi'],
  'Roberto Carlos', 'Ivete Sangalo', 'Anitta', ['Leonardo', 'Leonardo (cantor)'], 'Gusttavo Lima', 'Marília Mendonça',
  'Fernanda Montenegro', 'Tony Ramos', ['Didi', 'Renato Aragão'], ['Chaves', 'Roberto Gómez Bolaños'],
  ['Mr. Bean', 'Rowan Atkinson'], 'Charlie Chaplin', ['Einstein', 'Albert Einstein'],
];

const famosos: (string | [string, string])[] = [
  'Pelé', 'Anitta', 'Silvio Santos', 'Xuxa', 'Neymar', 'Ivete Sangalo', 'Ayrton Senna',
  'Fernanda Montenegro', 'Gilberto Gil', ['Marta', 'Marta (futebolista)'], 'Faustão', 'Hebe Camargo', 'Roberto Carlos',
  'Elis Regina', 'Tim Maia', 'Rita Lee', 'Caetano Veloso', ['Ronaldo Fenômeno', 'Ronaldo Nazário'], 'Gisele Bündchen',
  'Lázaro Ramos', 'Tarsila do Amaral', 'Machado de Assis', 'Santos Dumont', 'Luciano Huck',
  'Ana Maria Braga', 'Wagner Moura', 'Zeca Pagodinho', 'Rebeca Andrade', 'Cazuza', 'Tom Jobim',
];

function slug(name: string) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

const fromWiki = (themeId: string, entries: (string | [string, string])[]): Character[] =>
  entries.map((entry) => {
    const [name, wiki] = typeof entry === 'string' ? [entry, entry] : entry;
    return { id: `${themeId}-${slug(name)}`, name, wiki };
  });

export const THEMES: Theme[] = [
  {
    id: 'conhecidos',
    name: 'Todo Mundo Conhece',
    hint: '50 famosos do Brasil e do mundo',
    characters: fromWiki('conhecidos', conhecidos),
  },
  {
    id: 'turma',
    name: 'Turma Clássica',
    hint: '24 rostos desenhados',
    characters: classic.map(([name, traits]) => ({ id: `turma-${slug(name)}`, name, traits })),
  },
  {
    id: 'famosos-br',
    name: 'Famosos do Brasil',
    hint: '30 brasileiros de várias épocas',
    characters: fromWiki('famosos-br', famosos),
  },
];

export const getTheme = (id: string) => THEMES.find((t) => t.id === id);

/** Endereço da miniatura na Wikipédia e da página com autor e licença. */
export const getPhoto = (id: string) => (photos as Record<string, { src: string; credit: string } | undefined>)[id];

const byId = new Map(THEMES.flatMap((t) => t.characters).map((c) => [c.id, c]));
export const getCharacter = (id: string) => byId.get(id);
