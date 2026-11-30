import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// @ts-expect-error The canonical compiler is a plain JavaScript build plugin.
import { mediaTokens } from './scripts/media-tokens.mjs'

export default defineConfig({
  plugins: [react(), tailwindcss({ optimize: false })],
  css: { postcss: { plugins: [mediaTokens()] } },
  build: {
    cssMinify: false,
    lib: { entry: {
      index: 'src/index.ts',
      'renderers/index': 'src/renderers/index.ts',
      ...Object.fromEntries(['scheduling', 'timetable', 'task_board', 'cms', 'document', 'report', 'branding']
        .map(name => [`workspaces/${name}`, `src/workspaces/${name}.tsx`])),
    }, formats: ['es'], fileName: (_, name) => `${name}.js`, cssFileName: 'ui-react' },
    rollupOptions: {
      external: (id) => /^(react|react-dom|@inertiajs\/react|@inertiajs\/core)(\/|$)/.test(id),
    },
    sourcemap: true,
  },
})
