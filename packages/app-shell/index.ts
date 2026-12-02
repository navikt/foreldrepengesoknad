// Må være første import slik at polyfillene er på plass før resten av appen evalueres.
import './src/polyfills';

export { AppShell } from './src/AppShell';
export type { AppShellProps, AvailableLocale, MessagesByLocale } from './src/AppShell';
export { bootstrapApp } from './src/bootstrapApp';
export type { BootstrapAppOptions } from './src/bootstrapApp';
export { createDefaultQueryClient } from './src/createDefaultQueryClient';
export type { CreateDefaultQueryClientOptions } from './src/createDefaultQueryClient';
export { erUmyndigFeil } from './src/apiErrorUtils';
