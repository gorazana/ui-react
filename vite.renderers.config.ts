import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// @ts-expect-error Plain JavaScript compiler plugin from the accepted kit.
import { mediaTokens } from './scripts/media-tokens.mjs'

export default defineConfig({
  root: 'renderer-gallery', plugins: [react(), tailwindcss({ optimize: false })],
  css: { postcss: { plugins: [mediaTokens()] } },
  build: { outDir: '../renderer-dist', emptyOutDir: true, cssMinify: false, manifest: true,
    rollupOptions: { input: { gallery: resolve('renderer-gallery/index.html'), list: resolve('renderer-gallery/list.html') } } },
})
