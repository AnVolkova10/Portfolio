import type {
  LocalizedText,
  ProjectCategory,
  ProjectFormat,
  ProjectLinkKind,
  ProjectMetal,
  ProjectWork,
} from '../types/project';
import type { Side } from '../side/sideContext';
import { t } from './localized';

/** What belongs to the page as a whole and to no section. */
export const pageCopy = {
  skip: t('Saltar al contenido', 'Skip to content'),
  rights: t('Todos los derechos reservados.', 'All rights reserved.'),
  madeWith: t(
    'Hecho con React, TypeScript y Sass.',
    'Made with React, TypeScript and Sass.',
  ),
  /** What the scrollbar of Beyond code says when its ball is in. */
  goal: t('¡gol!', 'goal!'),
};

export const navCopy = {
  home: t('Ir al inicio', 'Go to the top'),
  links: t('Secciones', 'Sections'),
  projects: t('Proyectos', 'Projects'),
  skills: t('Habilidades', 'Skills'),
  about: t('Sobre mí', 'About'),
  resume: t('CV', 'Resume'),
  contact: t('Conectemos', "Let's connect"),
  side: t('Lado del portfolio', 'Portfolio side'),
  language: t('Idioma', 'Language'),
  menu: t('Menú', 'Menu'),
  closeMenu: t('Cerrar', 'Close'),
  backToTop: t('Volver arriba', 'Back to top'),
};

export const projectsCopy = {
  eyebrow: t('Proyectos', 'Projects'),
  title: {
    code: t('Lo que construí', 'What I have built'),
    beyond: t(
      'Lo que hago cuando no programo',
      'What I do when I am not coding',
    ),
  } satisfies Record<Side, LocalizedText>,
  filters: t('Filtrar proyectos', 'Filter projects'),
  categories: {
    professional: t('Profesional', 'Professional'),
    own: t('Mis apps', 'My apps'),
    lab: t('Prototipos', 'Prototypes'),
    'beyond-code': t('Juego y comunidad', 'Play & community'),
    audiovisual: t('Cine', 'Film'),
  } satisfies Record<ProjectCategory, LocalizedText>,
  order: t('Orden', 'Sort'),
  orders: {
    featured: t('Destacados', 'Featured'),
    newest: t('Más nuevos', 'Newest'),
    oldest: t('Más viejos', 'Oldest'),
    awarded: t('Premiados', 'Awarded'),
  },
  work: t('Trabajo', 'Work'),
  format: t('Formato', 'Format'),
  all: t('Todos', 'All'),
  works: {
    frontend: t('Frontend', 'Frontend'),
    fullstack: t('Full stack', 'Full stack'),
    integration: t('Integraciones', 'Integrations'),
    realtime: t('Tiempo real', 'Real time'),
    ai: t('IA', 'AI'),
    vision: t('Visión por computadora', 'Computer vision'),
    voice: t('Voz', 'Voice'),
    '3d': t('3D y AR', '3D & AR'),
    games: t('Juegos', 'Games'),
    design: t('Diseño de producto', 'Product design'),
    onsite: t('Trabajo en el lugar', 'On-site work'),
    automation: t('Automatización', 'Automation'),
    learning: t('Primeros pasos', 'First steps'),
  } satisfies Record<ProjectWork, LocalizedText>,
  formats: {
    digital: t('Digital', 'Digital'),
    phygital: t('Phygital', 'Phygital'),
    physical: t('Físico', 'Physical'),
  } satisfies Record<ProjectFormat, LocalizedText>,
  empty: t(
    'No hay proyectos con esos dos filtros juntos.',
    'No projects match those two filters together.',
  ),
  clear: t('Quitar filtros', 'Clear filters'),
  showAll: t('Ver los', 'Show all'),
  showLess: t('Ver menos', 'Show fewer'),
  open: t('Ver detalle de', 'See details of'),
  close: t('Cerrar', 'Close'),
  gallery: t('Imágenes del proyecto', 'Project pictures'),
  // The place of a picture among all of them, filled in where it is used.
  picture: t('Imagen {position} de {total}', 'Picture {position} of {total}'),
  role: t('Rol', 'Role'),
  client: t('Cliente', 'Client'),
  awards: t('Premios', 'Awards'),
  // A metal, and how it is called when the campaign won more than one.
  metals: {
    gold: { one: t('Oro', 'Gold'), many: t('Oros', 'Golds') },
    silver: { one: t('Plata', 'Silver'), many: t('Platas', 'Silvers') },
    bronze: { one: t('Bronce', 'Bronze'), many: t('Bronces', 'Bronzes') },
    // Not a metal: the name the festival gives it, in both languages.
    merit: { one: t('Merit', 'Merit'), many: t('Merits', 'Merits') },
  } satisfies Record<ProjectMetal, { one: LocalizedText; many: LocalizedText }>,
  and: t('y', 'and'),
  stack: t('Tecnologías', 'Stack'),
  tools: t('Herramientas y áreas', 'Tools & areas'),
  aiAssisted: t('Asistido con IA', 'AI assisted'),
  wip: t('En desarrollo', 'Work in progress'),
  // Each link is named for what it leads to.
  links: {
    video: t('Video del caso', 'Case video'),
    // The work itself is a video: a film, an episode, a reel.
    watch: t('Ver el video', 'Watch the video'),
    site: t('Sitio web', 'Website'),
    demo: t('Ver la demo', 'Watch the demo'),
    caseStudy: t('Leer el caso', 'Case study'),
    press: t('Nota de prensa', 'Press article'),
    post: t('Ver la publicación', 'See the post'),
    repository: t('Ver el código', 'See the code'),
  } satisfies Record<ProjectLinkKind, LocalizedText>,
};
