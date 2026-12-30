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
export default defineConfig({
  base: './',
  define: { __LICENSES__: JSON.stringify(notices) },
  plugins: [viteSingleFile()],
  build: { target: 'es2022', cssCodeSplit: false },
})
