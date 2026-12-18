export type Locale = 'es' | 'en';

export type ProjectStatus = 'draft' | 'published' | 'archived';

export type ProjectCategory =
  'professional' | 'own' | 'lab' | 'audiovisual' | 'beyond-code';

/** The kinds of work a project took, in the order the filter lists them. */
export const PROJECT_WORKS = [
  'frontend',
  'fullstack',
  'integration',
  'realtime',
  'ai',
  'vision',
  'voice',
  '3d',
  'games',
  'design',
  'onsite',
  'automation',
  'learning',
] as const;

export type ProjectWork = (typeof PROJECT_WORKS)[number];

/**
 * Where a project lives: on a screen anyone opens, in a place, or joining a
 * place or an object with a phone.
 */
export const PROJECT_FORMATS = ['digital', 'phygital', 'physical'] as const;

export type ProjectFormat = (typeof PROJECT_FORMATS)[number];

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
 * of the case is not called a demo, a film to watch is not called a case,
 * and a website is not called a project.
 */
export type ProjectLinkKind =
  | 'video'
  | 'watch'
  | 'site'
  | 'demo'
  | 'caseStudy'
  | 'press'
  | 'post'
  | 'repository';

export interface ProjectLink {
  kind: ProjectLinkKind;
  url: string;
  /** Its own name, when the kind is not enough: the two sites of a project. */
  label?: LocalizedText;
}

/** The level of a prize: a metal, or the merit some festivals give below them. */
export type ProjectMetal = 'gold' | 'silver' | 'bronze' | 'merit';

/** What the campaign of a project won at one festival, in one year. */
export interface ProjectAward {
  festival: string;
  /** A shorter name for the card, when the full one is long. */
  short?: string;
  year: number;
  /** One per prize. */
  metals: ProjectMetal[];
  /** Where the result can be read. */
  source: string;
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
  /** The kinds of work it took. Only the Code side is sorted this way. */
  work?: ProjectWork[];
  format?: ProjectFormat;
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
  /** What its campaign won, one entry per festival and year. */
  awards?: ProjectAward[];
}

/** The prizes of one festival as the page shows them, in one language. */
export interface ProjectAwardView {
  /** The festival and its year, as the detail view names it. */
  festival: string;
  /** The name the card has room for. */
  short: string;
  /** The best metal won there: the colour of its laurel. */
  best: ProjectMetal;
  /** How many prizes the campaign won there. */
  count: number;
  /** Each metal in words, best first: "Plata", "3 Bronces". */
  metals: string[];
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
  /** The same date as `YYYY-MM`, to put projects in order. */
  sortDate: string;
  /** The kinds of work it took. Empty where projects are not sorted so. */
  work: ProjectWork[];
  format?: ProjectFormat;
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
  /** What its campaign won, by festival. Empty when it won nothing. */
  awards: ProjectAwardView[];
  /** The whole stack, without versions. */
  stack: string[];
  /** The part of the stack the project stands on; every name is in `stack`. */
  coreStack: string[];
  /** What the card lists under the title. Empty when the card lists nothing. */
  cardStack: string[];
}
