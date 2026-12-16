export type Status = 'verified' | 'estimate' | 'disputed' | 'stub';

export interface Source {
  text: string;
  kind: 'primary' | 'secondary';
}

export interface Article {
  id: string;
  title: string;
  category: string;
  status: Status;
  what: string;
  who: string;
  hook: string;
  why: string;
  links: string[];
  sources: Source[];
  words: number;
}

export interface Route {
  id: string;
  title: string;
  steps: string[];
}

export interface Theme {
  bg: string;
  surface: string;
  ink: string;
  accent: string;
  accent2: string;
  display: string;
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
  chapters: string[];
  routes: Route[];
  artifactHint: string;
  theme: Theme;
  cards: Article[];
}
