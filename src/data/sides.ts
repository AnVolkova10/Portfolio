import type { Locale, LocalizedText } from '../types/project';
import type { Side } from '../side/sideContext';
import { t } from './localized';
import { projects, sideCategories } from './projects';

export interface SideCopy {
  /** Who is speaking on this side: the handle on one, the first name on the other. */
  persona: string;
  /** The name of the side, in each language. */
  name: LocalizedText;
  /** The same name cut short, for the nav where the full one does not fit. */
  shortName: LocalizedText;
  title: LocalizedText;
  lead: LocalizedText;
  tags: LocalizedText[];
  primaryCta: LocalizedText;
  switchCta: LocalizedText;
}

export const sideCopy: Record<Side, SideCopy> = {
  code: {
    persona: 'Volkova',
    name: { es: 'Código', en: 'Code' },
    shortName: { es: 'Código', en: 'Code' },
    title: t('Creative Developer'),
    lead: {
      es: 'Construyo activaciones de marca, experiencias en tiempo real e instalaciones interactivas, del diseño al evento en vivo.',
      en: 'I build brand activations, real-time experiences and interactive installations, from the design to the live event.',
    },
    tags: [
      t('React'),
      t('TypeScript'),
      t('Node.js'),
      t('Three.js'),
      { es: 'Tiempo real', en: 'Real time' },
    ],
    primaryCta: { es: 'Ver proyectos', en: 'See projects' },
    switchCta: { es: 'Ir más allá del código', en: 'Go to Beyond code' },
  },
  beyond: {
    persona: 'Ángela',
    name: { es: 'Más allá del código', en: 'Beyond code' },
    shortName: { es: 'Más allá', en: 'Beyond code' },
    title: {
      es: 'Juego, pelota y cine',
      en: 'Games, football and film',
    },
    lead: {
      es: 'Cuando no programo estoy en la cancha, en una mesa llena de juegos, dirigiendo D&D o jugando videojuegos. Y también hice cine.',
      en: 'When I am not coding I am on the pitch, at a table full of board games, running D&D or playing videogames. I also made films.',
    },
    tags: [
      { es: 'Fútbol', en: 'Football' },
      { es: 'Juegos de mesa', en: 'Board games' },
      t('D&D'),
      { es: 'Videojuegos', en: 'Videogames' },
      { es: 'Cine', en: 'Film' },
    ],
    primaryCta: { es: 'Ver proyectos', en: 'See projects' },
    switchCta: { es: 'Volver al código', en: 'Back to Code' },
  },
};

export const sideUi = {
  handleLabel: {
    es: 'Cambiar de lado del portfolio',
    en: 'Switch portfolio side',
  },
  catAlt: {
    es: 'Ravenna, una gata negra de ojos amarillos',
    en: 'Ravenna, a black cat with yellow eyes',
  },
  /** Under the cat written in code: what is typed becomes her letters. */
  catType: {
    es: 'escribí algo',
    en: 'type something',
  },
  stillsAlt: {
    es: 'Fotos de Más allá del código: fútbol, juegos de mesa, rol y cine',
    en: 'Pictures from Beyond code: football, board games, role-playing and film',
  },
} satisfies Record<string, LocalizedText>;

/**
 * The invitation written next to the line, on Code, until someone has crossed
 * over. Two short lines: it is written out one after the other.
 */
export const handleCall: Record<Locale, [string, string]> = {
  es: ['Conoceme más allá', 'del código'],
  en: ['Meet me beyond', 'the code'],
};

/** The three pictures that open the strip of Beyond code, in this order. */
const OPENING_STILLS = [
  'cocucha-fc',
  'board-game-collection',
  'game-over-animated-short-film',
];
/** After the opening, a picture of play comes after every this many of film. */
const FILMS_PER_PLAY = 4;

/**
 * The pictures of Beyond code: the cover of every entry of that side. The
 * opening three first, then the rest as the page orders them, with play and
 * film mixed so the strip does not run one kind after the other.
 */
export const beyondStills = (() => {
  const shown = projects.filter(
    (project) =>
      project.status === 'published' &&
      sideCategories.beyond.includes(project.category),
  );
  const opening = OPENING_STILLS.map((id) => {
    const project = shown.find((entry) => entry.id === id);

    if (!project) {
      throw new Error(`[sides] No cover for "${id}".`);
    }

    return project;
  });
  const rest = shown
    .filter((project) => !opening.includes(project))
    .sort((one, other) => one.order - other.order);
  const play = rest.filter((project) => project.category === 'beyond-code');
  const film = rest.filter((project) => project.category !== 'beyond-code');
  const mixed = film.flatMap((project, index) =>
    (index + 1) % FILMS_PER_PLAY === 0
      ? [project, ...play.splice(0, 1)]
      : [project],
  );

  // An entry with no cover has nothing to show here.
  return [...opening, ...mixed, ...play].flatMap((project) =>
    project.media.image ? [project.media.image.file] : [],
  );
})();
