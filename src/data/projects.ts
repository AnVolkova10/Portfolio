import type { Side } from '../side/sideContext';
import { projectsCopy } from './copy';
import rawProjects from './projects.json';
import { stackLabel } from './stackLabels';
import type {
  Locale,
  Project,
  ProjectCategory,
  ProjectImage,
  ProjectPicture,
  ProjectView,
} from '../types/project';
import { resolvePublicAsset } from '../utils/resolvePublicAsset';
import { withoutVersion } from '../utils/stackNames';
import { validateProjects } from '../utils/validateProjects';

const compareProjects = (first: Project, second: Project): number => {
  if (first.featured !== second.featured) {
    return first.featured ? -1 : 1;
  }

  if (
    first.category === 'own' &&
    second.category === 'own' &&
    first.order !== second.order
  ) {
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

/** Stack names as the page shows them: translated and without versions. */
const stackNames = (stack: string[], locale: Locale): string[] => [
  ...new Set(stack.map((item) => stackLabel(withoutVersion(item), locale))),
];

/** Which groups of the catalogue live on each side, in the order they show. */
export const sideCategories: Record<Side, ProjectCategory[]> = {
  code: ['professional', 'own', 'lab'],
  beyond: ['beyond-code', 'audiovisual'],
};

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
    summary: project.summary[locale],
    role: project.role[locale],
    client: project.client,
    workInProgress: project.workInProgress,
    aiUsage: formatAiUsage(project, locale),
    cover: toPicture(image, locale),
    gallery: (project.media.gallery ?? []).map((picture) =>
      toPicture(picture, locale),
    ),
    links: {
      live: project.links?.live,
      demo: project.links?.demo,
      caseStudy: project.links?.caseStudy,
      repository: project.links?.repository,
    },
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
