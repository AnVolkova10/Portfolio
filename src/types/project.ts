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
  /** The cover: what the card shows. */
  image?: ProjectImage;
  /**
   * What the detail view shows in turn, in its order, when one picture is not
   * enough to tell the project. They share a size, so only what changes moves.
   */
  gallery?: ProjectImage[];
  video?: ProjectVideo;
}

export interface ProjectReference {
  title: LocalizedText;
  url: string;
}

/**
 * What a link leads to. Each kind has its own name on the page, so a video
 * of the case is not called a demo and a website is not called a project.
 */
export type ProjectLinkKind =
  'video' | 'site' | 'demo' | 'caseStudy' | 'press' | 'post' | 'repository';

export interface ProjectLink {
  kind: ProjectLinkKind;
  url: string;
  /** Its own name, when the kind is not enough: the two sites of a project. */
  label?: LocalizedText;
}

export interface ProjectCardContent {
  title: LocalizedText;
  description: LocalizedText;
  stack: string[];
}

/** An AI tool and the model it ran with. */
export interface ProjectAiAgent {
  tool: string;
  model: string;
}

export interface ProjectAiUsage {
  /** Each tool with its own model, in the order they were used. */
  agents: ProjectAiAgent[];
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
  /** The links the detail view offers, in the order they are shown. */
  links: ProjectLink[];
  /** Sources about the project. Kept for its future page; not shown yet. */
  references?: ProjectReference[];
}

/** A picture as the page draws it: where it is, what it shows, how big. */
export interface ProjectPicture {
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
  /** The AI tools and models the project was built with, when it was. */
  aiUsage?: string;
  cover: ProjectPicture;
  /** The pictures of the detail view, in turn. Empty when the cover is all. */
  gallery: ProjectPicture[];
  /** The links out of the site, already named, in the order to show them. */
  links: { url: string; label: string }[];
  /** The whole stack, without versions. */
  stack: string[];
  /** The part of the stack the project stands on; every name is in `stack`. */
  coreStack: string[];
  /** What the card lists under the title. Empty when the card lists nothing. */
  cardStack: string[];
}
