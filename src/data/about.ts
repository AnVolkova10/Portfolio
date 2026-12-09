import type { LocalizedText } from '../types/project';

const t = (es: string, en: string): LocalizedText => ({ es, en });

export interface AboutPoint {
  id: string;
  title: LocalizedText;
  text: LocalizedText;
}

/** How the work gets done, in the words of the CV. */
export const workPoints: AboutPoint[] = [
  {
    id: 'end-to-end',
    title: t('De punta a punta', 'End to end'),
    text: t(
      'Tomo proyectos completos: frontend, backend, datos y despliegue, desde los diseños de Figma hasta que la experiencia está funcionando.',
      'I take on whole projects: frontend, backend, data and deployment, from the Figma designs until the experience is running.',
    ),
  },
  {
    id: 'on-site',
    title: t('En el lugar', 'On site'),
    text: t(
      'Acompaño las pruebas y los lanzamientos en persona, en museos, stands y eventos en vivo de Argentina y Paraguay.',
      'I support testing and launches in person, at museums, booths and live events in Argentina and Paraguay.',
    ),
  },
  {
    id: 'process',
    title: t('Con proceso propio', 'With my own process'),
    text: t(
      'Trabajo con agentes de IA bajo un proceso de especificaciones escritas, pruebas automatizadas y revisión de código.',
      'I work with AI agents under a process of written specs, automated tests and code review.',
    ),
  },
  {
    id: 'eye',
    title: t('Con ojo audiovisual', 'With an audiovisual eye'),
    text: t(
      'Soy Licenciada en Artes Audiovisuales: pienso las interfaces también desde la imagen, el ritmo y la historia que cuentan.',
      'I hold a degree in Audiovisual Arts: I also think of interfaces in terms of image, rhythm and the story they tell.',
    ),
  },
];

export const workFacts: { label: LocalizedText; value: LocalizedText }[] = [
  {
    label: t('Experiencia', 'Experience'),
    value: t('5 años', '5 years'),
  },
  {
    label: t('Hoy', 'Now'),
    value: t('Genosha, desde 2022', 'Genosha, since 2022'),
  },
  {
    label: t('Base', 'Based in'),
    value: t('La Plata, Argentina', 'La Plata, Argentina'),
  },
  {
    label: t('Idiomas', 'Languages'),
    value: t('Español nativo · Inglés C1', 'Native Spanish · C1 English'),
  },
];

/** Clients whose projects are already published in the catalogue. */
export const clients = [
  'Mastercard',
  'YPF',
  'Shell',
  'River Plate',
  'CONMEBOL',
  'Sprite',
  'NotCo',
  'JELL-O',
  'Newsan',
  'Progressive',
];

export const aboutCopy = {
  eyebrow: t('Sobre mí', 'About'),
  codeTitle: t('Cómo trabajo', 'How I work'),
  beyondTitle: t('Quién soy', 'Who I am'),
  clients: t('Trabajé para', 'I have worked for'),
};

export const skillsCopy = {
  eyebrow: t('Habilidades', 'Skills'),
  codeTitle: t('Con qué trabajo', 'What I work with'),
  beyondTitle: t('En qué ando', 'What I am into'),
};

export const contactCopy = {
  eyebrow: t('Contacto', 'Contact'),
  title: t('Hablemos', "Let's talk"),
  lead: t(
    'Escribime por acá o por donde te quede más cómodo.',
    'Write to me here or wherever suits you best.',
  ),
  directLabel: t('Directo', 'Direct'),
  optional: t('opcional', 'optional'),
  skip: t('Saltar al contenido', 'Skip to content'),
  madeWith: t(
    'Hecho con React, TypeScript y Sass.',
    'Made with React, TypeScript and Sass.',
  ),
};
