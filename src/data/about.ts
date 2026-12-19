import type { Locale, LocalizedText } from '../types/project';
import type { Side } from '../side/sideContext';
import { t } from './localized';

export interface AboutPoint {
  id: string;
  title: LocalizedText;
  text: LocalizedText;
}

/** How the work gets done, in the words of the CV: six points, in two rows. */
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
    id: 'prototypes',
    title: t('Prototipos e investigación', 'Prototypes and research'),
    text: t(
      'Desde 2025 pruebo si una idea se puede hacer antes de producirla: más de una docena de prototipos de visión por computadora, voz, OCR y WebGPU en el navegador. Están en Lab.',
      'Since 2025 I find out whether an idea can be built before it is produced: more than a dozen prototypes for computer vision, speech, OCR and WebGPU in the browser. They are in Lab.',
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
    id: 'detail',
    title: t('Con cuidado por el detalle', 'With care for detail'),
    text: t(
      'Me importa que funcione, y también cómo se ve y cómo se siente usarlo. Siempre que puedo dejo un easter egg para quien mire dos veces.',
      'I care that it works, and also how it looks and how it feels to use. Whenever I can, I leave an easter egg for whoever looks twice.',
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
  title: {
    code: t('Cómo trabajo', 'How I work'),
    beyond: t('Quién soy', 'Who I am'),
  } satisfies Record<Side, LocalizedText>,
  clients: t('Trabajé para', 'I have worked for'),
};
