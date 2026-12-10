export type Locale = 'es' | 'en';

export type ProjectStatus = 'draft' | 'published' | 'archived';

export type ProjectCategory =
  'professional' | 'own' | 'lab' | 'audiovisual' | 'beyond-code';

export interface LocalizedText {
  es: string;
  en: string;
}

export interface ProjectImage {
  file: string;
  width: number;
  height: number;
  alt: LocalizedText;
}

export interface ProjectVideo {
  url: string;
  title: LocalizedText;
}

export interface ProjectMedia {
  image?: ProjectImage;
  video?: ProjectVideo;
}

export interface ProjectReference {
  title: LocalizedText;
  url: string;
}

export interface ProjectLinks {
  live?: string;
  demo?: string;
  repository?: string;
  caseStudy?: string;
  historical?: string;
  references?: ProjectReference[];
}

export interface ProjectCardContent {
  title: LocalizedText;
  description: LocalizedText;
  stack: string[];
}

export interface ProjectAiUsage {
  tool: string;
  model: string;
  purpose: LocalizedText;
}

/**
 * An entry of the catalogue, as written in `data/projects.json`. It records
 * more than the page shows today: the long title, the slug, who the work was
 * for and with, videos and references are kept for the page each project
 * will have of its own.
 */
export interface Project {
  id: string;
  slug: string;
  status: ProjectStatus;
  category: ProjectCategory;
  featured: boolean;
  order: number;
  date: string;
  client?: string;
  agency?: string;
  productionCompany?: string;
  company?: string;
  aiAssisted: boolean;
  workInProgress: boolean;
  aiUsage?: ProjectAiUsage;
  title: LocalizedText;
  summary: LocalizedText;
  role: LocalizedText;
  stack: string[];
  card: ProjectCardContent;
  media: ProjectMedia;
  links?: ProjectLinks;
}

/** A cover as the page draws it: where it is, what it shows, how big it is. */
export interface ProjectCover {
  url: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * A project as the page shows it, in one language: what the card and the
 * detail view read. Built from a `Project` in `data/projects.ts`.
 */
export interface ProjectView {
  id: string;
  category: ProjectCategory;
  /** The side of the page the project belongs to. */
  side: 'code' | 'beyond';
  title: string;
  description: string;
  /** Month and year, as `MM/YYYY`. */
  date: string;
  summary: string;
  role: string;
  client?: string;
  workInProgress: boolean;
  /** The AI tool and model the project was built with, when it was. */
  aiUsage?: string;
  cover: ProjectCover;
  links: Pick<ProjectLinks, 'live' | 'demo' | 'caseStudy' | 'repository'>;
  /** The whole stack, without versions. */
  stack: string[];
  /** The part of the stack the project stands on; every name is in `stack`. */
  coreStack: string[];
  /** What the card lists under the title. Empty when the card lists nothing. */
  cardStack: string[];
}
