import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// @ts-expect-error The canonical compiler is a plain JavaScript build plugin.
import { mediaTokens } from './scripts/media-tokens.mjs'

export default defineConfig({
  root: 'gallery',
  plugins: [react(), tailwindcss({ optimize: false })],
  css: { postcss: { plugins: [mediaTokens()] } },
  build: { outDir: '../gallery-dist', emptyOutDir: true, cssMinify: false, sourcemap: true },
})
