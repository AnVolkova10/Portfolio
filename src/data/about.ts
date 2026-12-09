import type { Locale, LocalizedText } from '../types/project';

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
      'Acompaño las pruebas y los lanzamientos en persona, en museos, stands y eventos en vivo, en Argentina y en el exterior.',
      'I support testing and launches in person, at museums, booths and live events, in Argentina and abroad.',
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

/** A stretch of the presentation text: plain, a name in bold, or a phrase in italics. */
export type BioPart = string | { name: string } | { said: string };

/**
 * The presentation text of Beyond code. Each language is written on its own,
 * not translated from the other, so they can be edited separately.
 */
export const bio: Record<Locale, BioPart[]> = {
  es: [
    'Soy ',
    { name: 'Ángela Curzi' },
    ', programadora y Licenciada en Artes Audiovisuales. Capaz me conocés como ',
    { name: 'Volkova' },
    '. Soy de Mar del Plata, vivo en La Plata y hay una idea que me acompaña desde siempre: ',
    { said: 'el conocimiento nos hace libres' },
    '. Por eso no paro de aprender: quiero saber todo lo que pueda mientras tenga tiempo. Y al fin encontré un trabajo que amo: ',
    { said: '¡PROGRAMAR!' },
    ' Soy feliz frente a la compu, me devoro los libros y juego videojuegos cada vez que puedo. También juego al fútbol con amigxs, porque el equipo y la alegría valen lo mismo adentro y afuera de la pantalla. La carrera me cambió la forma de mirar: pienso las historias, las imágenes y las interfaces con el mismo ojo. Mi alma gemela es una gata que se llama ',
    { name: 'Ravenna' },
    '.',
  ],
  en: [
    'I’m ',
    { name: 'Ángela Curzi' },
    ', a programmer and Audiovisual Arts graduate—you might know me as ',
    { name: 'Volkova' },
    '. From Mar del Plata to La Plata, my path has been guided by a simple belief: ',
    { said: 'knowledge sets us free' },
    ". As a lifelong learner, I'm on a mission to soak up as much knowledge as possible before my time is up. I finally found a job I love: ",
    { said: 'CODING!' },
    ' I enjoy spending time with my computer, I eat books for dinner, and I play video games whenever I can. I also play football with friends, because teamwork and joy matter as much off the screen as they do on it. Studying Audiovisual Arts sharpened how I think about story, image, and interface. My soulmate is a cat named ',
    { name: 'Ravenna' },
    '.',
  ],
};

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
