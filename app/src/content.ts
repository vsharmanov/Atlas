import type { Article, Chapter, Route, StandMeta, Status, TableRow, Volume } from './types';
import type { Lang } from './i18n';

export function volumeTitle(volume: Volume, lang: Lang): string {
  return lang === 'en' && volume.en?.title ? volume.en.title : volume.title;
}

export function volumeSubtitle(volume: Volume, lang: Lang): string {
  return lang === 'en' && volume.en?.subtitle ? volume.en.subtitle : volume.subtitle;
}

export function volumeOne(volume: Volume, lang: Lang): string {
  return lang === 'en' && volume.en?.one ? volume.en.one : volume.one;
}

export function volumeMetaphor(volume: Volume, lang: Lang): string {
  return lang === 'en' && volume.en?.metaphor ? volume.en.metaphor : volume.metaphor;
}

export function volumeStandLabel(volume: Volume, lang: Lang): string {
  return lang === 'en' && volume.en?.stand ? volume.en.stand : volume.stand;
}

export function volumeArtifactHint(volume: Volume, lang: Lang): string {
  return lang === 'en' && volume.en?.artifactHint ? volume.en.artifactHint : volume.artifactHint;
}

export function localizedCategory(volume: Volume | undefined, category: string, lang: Lang): string {
  if (lang === 'en' && volume?.en?.categories?.[category]) return volume.en.categories[category];
  return category;
}

export function categoryLabelFor(category: string, volumes: Volume[], lang: Lang): string {
  if (lang !== 'en') return category;
  for (const volume of volumes) {
    const translated = volume.en?.categories?.[category];
    if (translated) return translated;
  }
  return category;
}

export function localizedChapter(volume: Volume, chapter: Chapter, lang: Lang): { title: string; summary: string } {
  const en = lang === 'en' ? volume.en?.chapters?.[chapter.id] : undefined;
  return { title: en?.title ?? chapter.title, summary: en?.summary ?? chapter.summary };
}

export function localizedRoute(volume: Volume, route: Route, lang: Lang): { title: string; summary: string } {
  const en = lang === 'en' ? volume.en?.routes?.[route.id] : undefined;
  return { title: en?.title ?? route.title, summary: en?.summary ?? route.summary ?? '' };
}

export function localizedStandMeta(volume: Volume, lang: Lang): StandMeta | undefined {
  const meta = volume.standMeta;
  if (!meta) return undefined;
  if (lang !== 'en' || !volume.en?.standMeta) return meta;
  const en = volume.en.standMeta;
  return {
    ...meta,
    title: en.title || meta.title,
    summary: en.summary || meta.summary,
    effects: (meta.effects || []).map((effect) => {
      const translated = en.effects?.[effect.id];
      return translated
        ? { ...effect, title: translated.title || effect.title, description: translated.description || effect.description }
        : effect;
    })
  };
}

export function articleTitle(card: Article, lang: Lang): string {
  return lang === 'en' && card.en?.title ? card.en.title : card.title;
}

export function articleField(card: Article, field: 'what' | 'who' | 'hook' | 'why', lang: Lang): string {
  const en = lang === 'en' ? card.en : undefined;
  return (en && en[field]) || card[field] || '';
}

export function articleFallback(card: Article, lang: Lang): boolean {
  return lang === 'en' && !card.en;
}

export function articleSearchText(card: Article): string {
  const base = `${card.title} ${card.category} ${card.group || ''} ${card.what} ${card.who} ${card.hook} ${card.why}`;
  if (!card.en) return base;
  return `${base} ${card.en.title} ${card.en.what} ${card.en.who} ${card.en.hook} ${card.en.why}`;
}

export interface LocalizedLink {
  label: string;
  source: string;
}

export interface LocalizedSource {
  text: string;
  kind: 'primary' | 'secondary';
  url: string;
}

export interface LocalizedBlock {
  id?: string;
  title: string;
  content?: string;
  table?: TableRow[];
}

export interface LocalizedArtifact {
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

export interface LocalizedArticle {
  id: string;
  title: string;
  category: string;
  status: Status;
  type?: string;
  what: string;
  who: string;
  hook: string;
  why: string;
  links: LocalizedLink[];
  sources: LocalizedSource[];
  blocks: LocalizedBlock[];
  artifacts: LocalizedArtifact[];
  fallback: boolean;
}

export function localizeArticle(card: Article, volume: Volume, lang: Lang): LocalizedArticle {
  const en = lang === 'en' ? card.en : undefined;
  const blocks: LocalizedBlock[] = (card.blocks || []).map((block, index) => {
    const translated = en?.blocks?.[index];
    return {
      ...(block.id ? { id: block.id } : {}),
      title: translated?.title ?? block.title,
      ...(block.content ? { content: translated?.content ?? block.content } : {}),
      ...(block.table ? { table: translated?.table ?? block.table } : {})
    };
  });
  const artifacts: LocalizedArtifact[] = (card.artifacts || []).map((artifact, index) => {
    const translated = en?.artifacts?.[index];
    return {
      type: artifact.type,
      caption: translated?.caption ?? artifact.caption,
      ...(artifact.file ? { file: artifact.file } : {}),
      ...(artifact.url ? { url: artifact.url } : {}),
      source: translated?.source ?? artifact.source,
      author: translated?.author ?? artifact.author,
      license: translated?.license ?? artifact.license,
      ...(artifact.obtained ? { obtained: artifact.obtained } : {}),
      allowed: artifact.allowed,
      ...(artifact.rows ? { rows: translated?.rows ?? artifact.rows } : {}),
      ...(artifact.content ? { content: translated?.content ?? artifact.content } : {})
    };
  });
  return {
    id: card.id,
    title: en?.title ?? card.title,
    category: localizedCategory(volume, card.category, lang),
    status: card.status,
    ...(card.type ? { type: card.type } : {}),
    what: en?.what ?? card.what,
    who: en?.who ?? card.who,
    hook: en?.hook ?? card.hook,
    why: en?.why ?? card.why,
    links: (card.links || []).map((source, index) => ({ label: en?.links?.[index] ?? source, source })),
    sources: (card.sources || []).map((source, index) => ({ text: en?.sources?.[index] ?? source.text, kind: source.kind, url: source.url })),
    blocks,
    artifacts,
    fallback: lang === 'en' && !en
  };
}
