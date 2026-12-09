import type { LocalizedText } from '../types/project';

export type FacetId = 'code' | 'beyond';

export interface FacetCopy {
  /** Who is speaking on this side: the handle on one, the first name on the other. */
  persona: string;
  name: LocalizedText;
  title: LocalizedText;
  lead: LocalizedText;
  tags: LocalizedText[];
  primaryCta: LocalizedText;
  switchCta: LocalizedText;
}

const same = (text: string): LocalizedText => ({ es: text, en: text });

export const facetCopy: Record<FacetId, FacetCopy> = {
  code: {
    persona: 'Volkova',
    name: same('Code'),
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
    name: same('Beyond code'),
    title: {
      es: 'Cine, juego y cancha',
      en: 'Film, play and the pitch',
    },
    lead: {
      es: 'Licenciada en Artes Audiovisuales y editora de video durante cuatro años. Fuera de la pantalla: fútbol, juegos de mesa y rol.',
      en: 'Audiovisual Arts graduate and video editor for four years. Off screen: football, board games and tabletop role-playing.',
    },
    tags: [
      { es: 'Cine', en: 'Film' },
      { es: 'Montaje', en: 'Editing' },
      { es: 'Fútbol', en: 'Football' },
      { es: 'Juegos de mesa', en: 'Board games' },
      same('D&D'),
    ],
    primaryCta: { es: 'Ver proyectos', en: 'See projects' },
    switchCta: { es: 'Volver a Code', en: 'Back to Code' },
  },
};

export const facetUi = {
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
