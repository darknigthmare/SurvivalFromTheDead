import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const libraries = [
  'three',
  'lucide',
  '@fontsource/anton',
  '@fontsource/barlow-condensed',
  '@fontsource/ibm-plex-mono',
]
const notices = libraries
  .map(
    (name) =>
      name + '\n' + readFileSync(new URL('./node_modules/' + name + '/LICENSE', import.meta.url), 'utf8'),
  )
  .join('\n\n')

// Preserve the runtime dependency notices inside the standalone distribution.
export default defineConfig(({ mode }) => {
  const web = mode === 'web'
  return {
    base: './',
    server: {
      port: 3000,
      strictPort: true,
      allowedHosts: process.env.CODEX_PREVIEW_HOST ? [process.env.CODEX_PREVIEW_HOST] : [],
    },
    preview: { port: 3000, strictPort: true },
    define: { __LICENSES__: JSON.stringify(notices) },
    plugins: web ? [] : [viteSingleFile()],
    build: {
      outDir: web ? 'dist-web' : 'dist',
      target: 'es2022',
      cssCodeSplit: false,
      ...(web ? { assetsInlineLimit: 0, chunkSizeWarningLimit: 700 } : {}),
    },
  }
})
