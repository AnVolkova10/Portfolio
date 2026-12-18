import type { Side } from '../side/sideContext';
import { projectsCopy } from './copy';
import rawProjects from './projects.json';
import { stackLabel } from './stackLabels';
import type {
  Locale,
  Project,
  ProjectAward,
  ProjectAwardView,
  ProjectCategory,
  ProjectFormat,
  ProjectImage,
  ProjectMetal,
  ProjectPicture,
  ProjectView,
  ProjectWork,
} from '../types/project';
import { PROJECT_FORMATS, PROJECT_WORKS } from '../types/project';
import { resolvePublicAsset } from '../utils/resolvePublicAsset';
import { withoutVersion } from '../utils/stackNames';
import { validateProjects } from '../utils/validateProjects';

const HAND_ORDERED: ProjectCategory[] = ['own', 'beyond-code'];

const compareProjects = (first: Project, second: Project): number => {
  // One category at a time: each has its own rule, and mixing them in one sort
  // would leave no order that fits them all.
  if (first.category !== second.category) {
    return first.category.localeCompare(second.category);
  }

  if (first.featured !== second.featured) {
    return first.featured ? -1 : 1;
  }

  // My own apps and what I do away from code go in the order I gave them:
  // there, the newest is not always what should come first.
  if (HAND_ORDERED.includes(first.category) && first.order !== second.order) {
    return first.order - second.order;
  }

  if (!first.featured && !second.featured) {
    const dateComparison = second.date.localeCompare(first.date);

    if (dateComparison !== 0) {
      return dateComparison;
    }
  }

  if (first.order !== second.order) {
    return first.order - second.order;
  }

  return second.date.localeCompare(first.date);
};

const formatDate = (date: string): string => {
  const [year, month] = date.split('-');

  return `${month}/${year}`;
};

/** A space that keeps the words on its two sides on the same line. */
const NO_BREAK = '\u00a0';

const formatAiUsage = (
  project: Project,
  locale: Locale,
): string | undefined => {
  if (!project.aiAssisted || !project.aiUsage) {
    return undefined;
  }

  // Each tool next to its own model: "Codex · X / Claude Code · Y". A pair is
  // never split between two lines: the line only breaks after a slash.
  const agents = project.aiUsage.agents
    .map((agent) => `${agent.tool} · ${agent.model}`.replaceAll(' ', NO_BREAK))
    .join(' / ');

  return `${projectsCopy.aiAssisted[locale]}: ${agents}`;
};

/** The levels of a prize, best first. */
const METALS: ProjectMetal[] = ['gold', 'silver', 'bronze', 'merit'];

/** The prizes of one festival: its best metal and each metal in words. */
const toAwardView = (award: ProjectAward, locale: Locale): ProjectAwardView => {
  const won = METALS.filter((metal) => award.metals.includes(metal));

  return {
    festival: `${award.festival} ${award.year}`,
    short: award.short ?? award.festival,
    best: won[0],
    count: award.metals.length,
    metals: won.map((metal) => {
      const times = award.metals.filter((item) => item === metal).length;
      const words = projectsCopy.metals[metal];

      // The number never parts from its metal at the end of a line.
      return times > 1
        ? `${times}${NO_BREAK}${words.many[locale]}`
        : words.one[locale];
    }),
  };
};

/** Stack names as the page shows them: translated and without versions. */
const stackNames = (stack: string[], locale: Locale): string[] => [
  ...new Set(stack.map((item) => stackLabel(withoutVersion(item), locale))),
];

/** Which groups of the catalogue live on each side, in the order they show. */
export const sideCategories: Record<Side, ProjectCategory[]> = {
  code: ['professional', 'own', 'lab'],
  beyond: ['beyond-code', 'audiovisual'],
};

/** The ways a group of projects can be put in order, the usual one first. */
export const PROJECT_ORDERS = [
  'featured',
  'newest',
  'oldest',
  'awarded',
] as const;

export type ProjectOrder = (typeof PROJECT_ORDERS)[number];

const prizes = (project: ProjectView): number =>
  project.awards.reduce((total, award) => total + award.count, 0);

/**
 * A group of projects in the order asked for. `featured` is the order of the
 * catalogue. The others keep it between projects that tie, so a list never
 * shuffles what it has no reason to move.
 */
export const orderProjects = (
  list: ProjectView[],
  order: ProjectOrder,
): ProjectView[] => {
  switch (order) {
    case 'newest':
      return [...list].sort((first, second) =>
        second.sortDate.localeCompare(first.sortDate),
      );
    case 'oldest':
      return [...list].sort((first, second) =>
        first.sortDate.localeCompare(second.sortDate),
      );
    case 'awarded':
      return [...list].sort((first, second) => prizes(second) - prizes(first));
    default:
      return list;
  }
};

/** The orders a group offers: the prizes one only where something won. */
export const ordersFor = (list: ProjectView[]): ProjectOrder[] =>
  PROJECT_ORDERS.filter(
    (order) =>
      order !== 'awarded' || list.some((project) => prizes(project) > 0),
  );

/** What a group is narrowed down to. `all` leaves that side of it alone. */
export interface ProjectFilter {
  work: ProjectWork | 'all';
  format: ProjectFormat | 'all';
}

/** The projects of a group that took a kind of work and live in a format. */
export const filterProjects = (
  list: ProjectView[],
  { work, format }: ProjectFilter,
): ProjectView[] =>
  list.filter(
    (project) =>
      (work === 'all' || project.work.includes(work)) &&
      (format === 'all' || project.format === format),
  );

/** The kinds of work found in a group, in the order the filter lists them. */
export const worksIn = (list: ProjectView[]): ProjectWork[] =>
  PROJECT_WORKS.filter((work) =>
    list.some((project) => project.work.includes(work)),
  );

/** The formats found in a group, from the screen to the place. */
export const formatsIn = (list: ProjectView[]): ProjectFormat[] =>
  PROJECT_FORMATS.filter((format) =>
    list.some((project) => project.format === format),
  );

/** How many of the core stack items fit on a card before it gets noisy. */
const CARD_STACK = 3;

const toPicture = (image: ProjectImage, locale: Locale): ProjectPicture => ({
  url: resolvePublicAsset(image.file),
  alt: image.alt[locale],
  width: image.width,
  height: image.height,
});

const toProjectView = (project: Project, locale: Locale): ProjectView => {
  const image = project.media.image;

  if (!image) {
    throw new Error(
      `[projects.json] The published project "${project.id}" has no cover.`,
    );
  }

  const coreStack = stackNames(project.card.stack, locale);

  return {
    id: project.id,
    category: project.category,
    side: sideCategories.code.includes(project.category) ? 'code' : 'beyond',
    title: project.card.title[locale],
    description: project.card.description[locale],
    date: formatDate(project.date),
    sortDate: project.date,
    work: project.work ?? [],
    format: project.format,
    summary: project.summary[locale],
    role: project.role[locale],
    client: project.client,
    workInProgress: project.workInProgress,
    aiUsage: formatAiUsage(project, locale),
    cover: toPicture(image, locale),
    gallery: (project.media.gallery ?? []).map((picture) =>
      toPicture(picture, locale),
    ),
    links: project.links.map((link) => ({
      url: link.url,
      label: (link.label ?? projectsCopy.links[link.kind])[locale],
    })),
    awards: (project.awards ?? []).map((award) => toAwardView(award, locale)),
    stack: stackNames(project.stack, locale),
    coreStack,
    // Film entries list crafts, and the card already says them in words.
    cardStack:
      project.category === 'audiovisual' ? [] : coreStack.slice(0, CARD_STACK),
  };
};

export const projects = validateProjects(rawProjects);

export const publishedProjects = projects
  .filter((project) => project.status === 'published')
  .sort(compareProjects);

export const getProjectsByCategory = (
  category: ProjectCategory,
  locale: Locale = 'en',
): ProjectView[] =>
  publishedProjects
    .filter((project) => project.category === category)
    .map((project) => toProjectView(project, locale));
