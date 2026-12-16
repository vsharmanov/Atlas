import type { JSX } from 'solid-js';
import type { Volume } from './types';

export function themeStyle(v: Volume): JSX.CSSProperties {
  return {
    '--bg': v.theme.bg,
    '--surface': v.theme.surface,
    '--ink': v.theme.ink,
    '--accent': v.theme.accent,
    '--accent2': v.theme.accent2,
    '--display': v.theme.display
  } as JSX.CSSProperties;
}

export function statusClass(status: string): string {
  return `status status-${status}`;
}
