declare module 'astro-better-admonitions' {
  import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

  export interface AdmonitionTypeConfig {
    label: string;
    color: string;
    icon?: { viewBox: string; d: string };
  }

  export const Admonition: AstroComponentFactory;
  export const DEFAULT_TYPES: Record<string, AdmonitionTypeConfig>;
}
