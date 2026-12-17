import type { JSX } from 'solid-js';
import type { ResolvedTheme, Volume } from './types';

export function themeStyle(v: Volume, mode: ResolvedTheme = 'dark'): JSX.CSSProperties {
  const theme = v.themes?.[mode] ?? v.theme;
  return {
    '--bg': theme.bg,
    '--surface': theme.surface,
    '--ink': theme.ink,
    '--accent': theme.accent,
    '--accent2': theme.accent2,
    '--display': theme.display
  } as JSX.CSSProperties;
}

export function statusClass(status: string): string {
  return `status status-${status}`;
}
