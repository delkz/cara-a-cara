import { CONHECIDOS } from './conhecidos.ts';
import comFoto from './com-foto.json' with { type: 'json' };
import { TURMA, type Traits } from './turma.ts';

export type Character = {
  id: string;
  name: string;
  /** Rosto desenhado. Sem ele, a foto vem do artigo `wiki` na Wikipédia em português. */
  traits?: Traits;
  wiki?: string;
  /** Nome do arquivo em public/fotos, sem extensão. */
  photo?: string;
  /** Área (política, esporte...), para o tabuleiro sair misturado. */
  group?: string;
};
export type Theme = { id: string; name: string; hint: string; characters: Character[] };

const FAMOSOS_BR = [
  'Pelé', 'Anitta', 'Silvio Santos', 'Xuxa', 'Neymar', 'Ivete Sangalo', 'Ayrton Senna', 'Fernanda Montenegro',
  'Gilberto Gil', 'Marta', 'Faustão', 'Hebe Camargo', 'Roberto Carlos', 'Elis Regina', 'Tim Maia', 'Rita Lee',
  'Caetano Veloso', 'Ronaldo Fenômeno', 'Gisele Bündchen', 'Lázaro Ramos', 'Tarsila do Amaral', 'Machado de Assis',
  'Santos Dumont', 'Luciano Huck', 'Ana Maria Braga', 'Wagner Moura', 'Zeca Pagodinho', 'Rebeca Andrade', 'Cazuza',
  'Tom Jobim',
];

function slug(name: string) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

/** Todo mundo da lista, mesmo quem ainda está sem foto: é o que `npm run fotos` percorre. */
export const ALL_PEOPLE: Character[] = Object.entries(CONHECIDOS).flatMap(([group, people]) =>
  people.map((entry) => {
    const [name, wiki] = typeof entry === 'string' ? [entry, entry] : entry;
    const photo = slug(name);
    return { id: `conhecidos-${photo}`, name, wiki, group, photo };
  }),
);

/** Sem foto não dá para jogar. */
const withPhoto = new Set(comFoto);
const conhecidos = ALL_PEOPLE.filter((c) => withPhoto.has(c.photo!));

export const THEMES: Theme[] = [
  {
    id: 'conhecidos',
    name: 'Todo Mundo Conhece',
    hint: 'Centenas de famosos do Brasil e do mundo',
    characters: conhecidos,
  },
  {
    id: 'turma',
    name: 'Turma Clássica',
    hint: '24 rostos desenhados',
    characters: TURMA.map(([name, traits]) => ({ id: `turma-${slug(name)}`, name, traits })),
  },
  {
    id: 'famosos-br',
    name: 'Famosos do Brasil',
    hint: '30 brasileiros de várias épocas',
    characters: conhecidos
      .filter((c) => FAMOSOS_BR.includes(c.name))
      .map((c) => ({ ...c, id: `famosos-br-${c.photo}` })),
  },
];

export const getTheme = (id: string) => THEMES.find((t) => t.id === id);

const byId = new Map([...ALL_PEOPLE, ...THEMES.flatMap((t) => t.characters)].map((c) => [c.id, c]));

/** Uma partida aberta pode ter alguém que já saiu da lista: a carta segue valendo, só com o nome. */
export function getCharacter(id: string): Character {
  const themeId = THEMES.map((t) => t.id).find((t) => id.startsWith(`${t}-`)) ?? '';
  const name = id.slice(themeId.length + 1).replace(/(^|-)(\w)/g, (_, dash, letter) => (dash && ' ') + letter.toUpperCase());
  return byId.get(id) ?? { id, name };
}
