import { defineConfig } from 'tsdown';
import { baseConfig } from '../../tsdown.base.mjs';

export default defineConfig({
  ...baseConfig,
  entry: ['src/index.ts'],
  // Dependencies are ESM-only, as Astro itself
  format: ['esm'],
  dts: true
});
