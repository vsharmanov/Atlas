export type Status = 'verified' | 'estimate' | 'disputed' | 'stub';
export type TextScale = 100 | 115 | 130;
export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface Source {
  text: string;
  kind: 'primary' | 'secondary';
  url: string;
}

export interface TableRow {
  label: string;
  value: string;
}

export interface Block {
  id?: string;
  title: string;
  content?: string;
  table?: TableRow[];
}

export interface Artifact {
  type: string;
  caption: string;
  file?: string;
  url?: string;
  source: string;
  author: string;
  license: string;
  obtained?: string;
  allowed: boolean;
  rows?: TableRow[];
  content?: string;
}

export interface Article {
  id: string;
  title: string;
  category: string;
  group: string;
  priority: string;
  status: Status;
  what: string;
  who: string;
  hook: string;
  why: string;
  links: string[];
  sources: Source[];
  words: number;
  type?: string;
  blocks?: Block[];
  artifacts?: Artifact[];
}

export interface Chapter {
  id: string;
  title: string;
  summary: string;
  keyArticles: string[];
  articleIds: string[];
}

export interface Route {
  id: string;
  title: string;
  summary?: string;
  steps: string[];
}

export interface StandEffect {
  id: string;
  title: string;
  description: string;
}

export interface StandMeta {
  id: string;
  kind?: string;
  title: string;
  summary: string;
  defaultEffect: string;
  defaultSpeed: number;
  effects: StandEffect[];
  conceptEffects?: string[];
}

export interface Theme {
  bg: string;
  surface: string;
  ink: string;
  accent: string;
  accent2: string;
  display: string;
}

export interface ContentPack {
  schema: 1;
  version: string;
  createdAt?: string;
  checksum: string;
  volumes: Volume[];
}

export interface Volume {
  slug: string;
  num: string;
  dir: string;
  title: string;
  subtitle: string;
  one: string;
  metaphor: string;
  stand: string;
  total: number;
  filled: number;
  chapters: Chapter[];
  routes: Route[];
  standMeta?: StandMeta;
  pilotMetaVersion?: number;
  pilotMetaUpdated?: string;
  artifactHint: string;
  theme: Theme;
  themes: { light: Theme; dark: Theme };
  cards: Article[];
}
