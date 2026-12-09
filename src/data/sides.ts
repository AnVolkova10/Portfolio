import type { LocalizedText } from '../types/project';
import type { Side } from '../side/sideContext';

export interface SideCopy {
  /** Who is speaking on this side: the handle on one, the first name on the other. */
  persona: string;
  /** The name of the side. It is the same in both languages. */
  name: string;
  title: LocalizedText;
  lead: LocalizedText;
  tags: LocalizedText[];
  primaryCta: LocalizedText;
  switchCta: LocalizedText;
}

const same = (text: string): LocalizedText => ({ es: text, en: text });

export const sideCopy: Record<Side, SideCopy> = {
  code: {
    persona: 'Volkova',
    name: 'Code',
    title: same('Creative Developer'),
    lead: {
      es: 'Construyo activaciones de marca, experiencias en tiempo real e instalaciones interactivas, del diseño al evento en vivo.',
      en: 'I build brand activations, real-time experiences and interactive installations, from the design to the live event.',
    },
    tags: [
      same('React'),
      same('TypeScript'),
      same('Node.js'),
      same('Three.js'),
      { es: 'Tiempo real', en: 'Real time' },
    ],
    primaryCta: { es: 'Ver proyectos', en: 'See projects' },
    switchCta: { es: 'Ir a Beyond code', en: 'Go to Beyond code' },
  },
  beyond: {
    persona: 'Ángela',
    name: 'Beyond code',
    title: {
      es: 'Juego, pelota y cine',
      en: 'Games, football and film',
    },
    lead: {
      es: 'Fuera de la pantalla juego al fútbol, a juegos de mesa, a D&D y a videojuegos. También soy Licenciada en Artes Audiovisuales y edité video durante cuatro años.',
      en: 'Off screen I play football, board games, D&D and videogames. I am also an Audiovisual Arts graduate and edited video for four years.',
    },
    tags: [
      { es: 'Fútbol', en: 'Football' },
      { es: 'Juegos de mesa', en: 'Board games' },
      same('D&D'),
      { es: 'Videojuegos', en: 'Videogames' },
      { es: 'Cine', en: 'Film' },
    ],
    primaryCta: { es: 'Ver proyectos', en: 'See projects' },
    switchCta: { es: 'Volver a Code', en: 'Back to Code' },
  },
};

export const sideUi = {
  handleLabel: {
    es: 'Cambiar de lado del portfolio',
    en: 'Switch portfolio side',
  },
  handleHint: {
    es: 'Arrastrá',
    en: 'Drag',
  },
  catAlt: {
    es: 'Ilustración de una gata negra',
    en: 'Illustration of a black cat',
  },
  stillsAlt: {
    es: 'Fotogramas de cortometrajes',
    en: 'Stills from short films',
  },
} satisfies Record<string, LocalizedText>;

/** Placeholder stills for the Beyond side; the final picture is still to be chosen. */
export const beyondStills = [
  'images/projects/distancia-critica-experimental-short-film.png',
  'images/projects/a-day-in-a-life-short-film.png',
  'images/projects/piquenique-short-film.png',
];
