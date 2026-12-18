import type {
  LocalizedText,
  Project,
  ProjectAiAgent,
  ProjectAiUsage,
  ProjectAward,
  ProjectCategory,
  ProjectFormat,
  ProjectImage,
  ProjectLink,
  ProjectLinkKind,
  ProjectMedia,
  ProjectMetal,
  ProjectReference,
  ProjectStatus,
  ProjectVideo,
  ProjectWork,
} from '../types/project';
import { PROJECT_FORMATS, PROJECT_WORKS } from '../types/project';
import { withoutVersion } from './stackNames';

const projectStatuses: ProjectStatus[] = ['draft', 'published', 'archived'];
const projectLinkKinds: ProjectLinkKind[] = [
  'video',
  'watch',
  'site',
  'demo',
  'caseStudy',
  'press',
  'post',
  'repository',
];
const projectMetals: ProjectMetal[] = ['gold', 'silver', 'bronze', 'merit'];
const projectCategories: ProjectCategory[] = [
  'professional',
  'own',
  'lab',
  'audiovisual',
  'beyond-code',
];

const validationError = (path: string, message: string): never => {
  throw new Error(`[projects.json] ${path}: ${message}`);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const requireRecord = (
  value: unknown,
  path: string,
): Record<string, unknown> => {
  if (!isRecord(value)) {
    return validationError(path, 'must be an object.');
  }

  return value;
};

const requireString = (value: unknown, path: string): string => {
  if (typeof value !== 'string' || value.trim() === '') {
    return validationError(path, 'must be a non-empty text.');
  }

  return value;
};

const requireOptionalString = (
  value: unknown,
  path: string,
): string | undefined =>
  value === undefined ? undefined : requireString(value, path);

const requireBoolean = (value: unknown, path: string): boolean => {
  if (typeof value !== 'boolean') {
    return validationError(path, 'must be a boolean.');
  }

  return value;
};

const requirePositiveInteger = (value: unknown, path: string): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    return validationError(path, 'must be a positive whole number.');
  }

  return value;
};

const requireNonNegativeInteger = (value: unknown, path: string): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return validationError(path, 'must be a whole number, zero or more.');
  }

  return value;
};

const requireStringArray = (value: unknown, path: string): string[] => {
  if (!Array.isArray(value) || value.length === 0) {
    return validationError(path, 'must be a list with at least one item.');
  }

  return value.map((item, index) => requireString(item, `${path}[${index}]`));
};

const requireLocalizedText = (value: unknown, path: string): LocalizedText => {
  const localizedText = requireRecord(value, path);

  return {
    es: requireString(localizedText.es, `${path}.es`),
    en: requireString(localizedText.en, `${path}.en`),
  };
};

const requireAiAgent = (value: unknown, path: string): ProjectAiAgent => {
  const agent = requireRecord(value, path);

  return {
    tool: requireString(agent.tool, `${path}.tool`),
    model: requireString(agent.model, `${path}.model`),
  };
};

const requireAiUsage = (value: unknown, path: string): ProjectAiUsage => {
  const aiUsage = requireRecord(value, path);

  if (!Array.isArray(aiUsage.agents) || aiUsage.agents.length === 0) {
    return validationError(
      `${path}.agents`,
      'must list at least one tool with its model.',
    );
  }

  return {
    agents: aiUsage.agents.map((agent, index) =>
      requireAiAgent(agent, `${path}.agents[${index}]`),
    ),
    purpose: requireLocalizedText(aiUsage.purpose, `${path}.purpose`),
  };
};

const requireUrl = (value: unknown, path: string): string => {
  const url = requireString(value, path);

  try {
    const parsedUrl = new URL(url);

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return validationError(path, 'must use http or https.');
    }
  } catch {
    return validationError(path, 'must be a valid URL.');
  }

  return url;
};

const requireImage = (value: unknown, path: string): ProjectImage => {
  const image = requireRecord(value, path);

  return {
    file: requireString(image.file, `${path}.file`),
    width: requirePositiveInteger(image.width, `${path}.width`),
    height: requirePositiveInteger(image.height, `${path}.height`),
    alt: requireLocalizedText(image.alt, `${path}.alt`),
  };
};

const requireVideo = (value: unknown, path: string): ProjectVideo => {
  const video = requireRecord(value, path);

  return {
    url: requireUrl(video.url, `${path}.url`),
    title: requireLocalizedText(video.title, `${path}.title`),
  };
};

const requireMedia = (value: unknown, path: string): ProjectMedia => {
  const media = requireRecord(value, path);
  const image =
    media.image === undefined
      ? undefined
      : requireImage(media.image, `${path}.image`);
  const video =
    media.video === undefined
      ? undefined
      : requireVideo(media.video, `${path}.video`);

  if (!image && !video) {
    return validationError(path, 'must have an image or a video.');
  }

  if (media.gallery === undefined) {
    return { image, video };
  }

  // One picture is a cover, not a gallery.
  if (!Array.isArray(media.gallery) || media.gallery.length < 2) {
    return validationError(
      `${path}.gallery`,
      'must list at least two pictures.',
    );
  }

  const gallery = media.gallery.map((picture, index) =>
    requireImage(picture, `${path}.gallery[${index}]`),
  );

  return { image, gallery, video };
};

const requireReference = (value: unknown, path: string): ProjectReference => {
  const reference = requireRecord(value, path);

  return {
    title: requireLocalizedText(reference.title, `${path}.title`),
    url: requireUrl(reference.url, `${path}.url`),
  };
};

const requireLink = (value: unknown, path: string): ProjectLink => {
  const link = requireRecord(value, path);
  const kind = requireString(link.kind, `${path}.kind`);

  if (!projectLinkKinds.includes(kind as ProjectLinkKind)) {
    return validationError(
      `${path}.kind`,
      `must be one of: ${projectLinkKinds.join(', ')}.`,
    );
  }

  return {
    kind: kind as ProjectLinkKind,
    url: requireUrl(link.url, `${path}.url`),
    label:
      link.label === undefined
        ? undefined
        : requireLocalizedText(link.label, `${path}.label`),
  };
};

const requireAward = (value: unknown, path: string): ProjectAward => {
  const award = requireRecord(value, path);

  if (!Array.isArray(award.metals) || award.metals.length === 0) {
    return validationError(`${path}.metals`, 'must list at least one metal.');
  }

  const metals = award.metals.map((metal, index) => {
    if (!projectMetals.includes(metal as ProjectMetal)) {
      return validationError(
        `${path}.metals[${index}]`,
        `must be one of: ${projectMetals.join(', ')}.`,
      );
    }

    return metal as ProjectMetal;
  });

  return {
    festival: requireString(award.festival, `${path}.festival`),
    short: requireOptionalString(award.short, `${path}.short`),
    year: requirePositiveInteger(award.year, `${path}.year`),
    metals,
    // A prize is only listed with the page where it can be read.
    source: requireUrl(award.source, `${path}.source`),
  };
};

const requireList = <Item>(
  value: unknown,
  path: string,
  requireItem: (item: unknown, path: string) => Item,
): Item[] => {
  if (!Array.isArray(value)) {
    return validationError(path, 'must be a list.');
  }

  return value.map((item, index) => requireItem(item, `${path}[${index}]`));
};

const requireProject = (value: unknown, path: string): Project => {
  const project = requireRecord(value, path);
  const status = requireString(project.status, `${path}.status`);
  const category = requireString(project.category, `${path}.category`);

  if (!projectStatuses.includes(status as ProjectStatus)) {
    return validationError(
      `${path}.status`,
      `must be one of: ${projectStatuses.join(', ')}.`,
    );
  }

  if (!projectCategories.includes(category as ProjectCategory)) {
    return validationError(
      `${path}.category`,
      `must be one of: ${projectCategories.join(', ')}.`,
    );
  }

  const date = requireString(project.date, `${path}.date`);

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(date)) {
    return validationError(`${path}.date`, 'must be written as YYYY-MM.');
  }

  const card = requireRecord(project.card, `${path}.card`);
  const media = requireMedia(project.media, `${path}.media`);
  const links =
    project.links === undefined
      ? []
      : requireList(project.links, `${path}.links`, requireLink);
  // The page tells the links of a project apart by their address.
  const repeated = links.findIndex(
    (link, index) => links.findIndex((item) => item.url === link.url) < index,
  );

  if (repeated !== -1) {
    return validationError(
      `${path}.links[${repeated}].url`,
      'repeats the address of another link.',
    );
  }

  const references =
    project.references === undefined
      ? undefined
      : requireList(project.references, `${path}.references`, requireReference);
  const awards =
    project.awards === undefined
      ? undefined
      : requireList(project.awards, `${path}.awards`, requireAward);
  const aiUsage =
    project.aiUsage === undefined
      ? undefined
      : requireAiUsage(project.aiUsage, `${path}.aiUsage`);
  const aiAssisted = requireBoolean(project.aiAssisted, `${path}.aiAssisted`);
  const work =
    project.work === undefined
      ? undefined
      : requireStringArray(project.work, `${path}.work`).map((item, index) =>
          (PROJECT_WORKS as readonly string[]).includes(item)
            ? (item as ProjectWork)
            : validationError(
                `${path}.work[${index}]`,
                `must be one of: ${PROJECT_WORKS.join(', ')}.`,
              ),
        );

  if (
    project.format !== undefined &&
    !(PROJECT_FORMATS as readonly unknown[]).includes(project.format)
  ) {
    return validationError(
      `${path}.format`,
      `must be one of: ${PROJECT_FORMATS.join(', ')}.`,
    );
  }

  const workInProgress =
    project.workInProgress === undefined
      ? false
      : requireBoolean(project.workInProgress, `${path}.workInProgress`);

  if (status === 'published' && !media.image) {
    return validationError(
      `${path}.media.image`,
      'is required for a published project: the grid shows a cover.',
    );
  }

  if (aiAssisted && !aiUsage) {
    return validationError(
      `${path}.aiUsage`,
      'is required when aiAssisted is true.',
    );
  }

  const stack = requireStringArray(project.stack, `${path}.stack`);
  const coreStack = requireStringArray(card.stack, `${path}.card.stack`);
  const stackNames = new Set(stack.map(withoutVersion));
  // The card lists the core of the stack: the detail view marks those same
  // names, so each one has to be in the full list.
  const stray = coreStack.find((item) => !stackNames.has(withoutVersion(item)));

  if (stray) {
    return validationError(
      `${path}.card.stack`,
      `lists "${stray}", which is not in stack.`,
    );
  }

  return {
    id: requireString(project.id, `${path}.id`),
    slug: requireString(project.slug, `${path}.slug`),
    status: status as ProjectStatus,
    category: category as ProjectCategory,
    featured: requireBoolean(project.featured, `${path}.featured`),
    order: requireNonNegativeInteger(project.order, `${path}.order`),
    date,
    work,
    format: project.format as ProjectFormat | undefined,
    client: requireOptionalString(project.client, `${path}.client`),
    agency: requireOptionalString(project.agency, `${path}.agency`),
    productionCompany: requireOptionalString(
      project.productionCompany,
      `${path}.productionCompany`,
    ),
    company: requireOptionalString(project.company, `${path}.company`),
    aiAssisted,
    workInProgress,
    aiUsage,
    title: requireLocalizedText(project.title, `${path}.title`),
    summary: requireLocalizedText(project.summary, `${path}.summary`),
    role: requireLocalizedText(project.role, `${path}.role`),
    stack,
    card: {
      title: requireLocalizedText(card.title, `${path}.card.title`),
      description: requireLocalizedText(
        card.description,
        `${path}.card.description`,
      ),
      stack: coreStack,
    },
    media,
    links,
    references,
    awards,
  };
};

const requireUniqueValue = (
  value: string,
  path: string,
  seenValues: Set<string>,
): void => {
  if (seenValues.has(value)) {
    validationError(path, `the value "${value}" is used twice.`);
  }

  seenValues.add(value);
};

export const validateProjects = (value: unknown): Project[] => {
  if (!Array.isArray(value)) {
    return validationError('root', 'must be a list of projects.');
  }

  const projects = value.map((project, index) =>
    requireProject(project, `projects[${index}]`),
  );
  const ids = new Set<string>();
  const slugs = new Set<string>();

  projects.forEach((project, index) => {
    requireUniqueValue(project.id, `projects[${index}].id`, ids);
    requireUniqueValue(project.slug, `projects[${index}].slug`, slugs);
  });

  return projects;
};
