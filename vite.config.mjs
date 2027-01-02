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
  .concat(readFileSync(new URL('./src/art/asphalt-credit.txt',import.meta.url),'utf8'))
  .concat(readFileSync(new URL('./src/art/cloth-credit.txt', import.meta.url), 'utf8'))
  .concat(readFileSync(new URL('./src/art/humans-credit.txt', import.meta.url), 'utf8'))
  .concat(readFileSync(new URL('./src/art/fair-motion.txt', import.meta.url), 'utf8'))
  .concat(
    'Cartographie des secteurs © OpenStreetMap contributors · https://www.openstreetmap.org/copyright · Open Database License 1.0 · https://opendatacommons.org/licenses/odbl/1-0/ · Base téléchargeable dans Mode de jeu → Terre 1:1. Globe Natural Earth, domaine public.',
  )
  .join('\n\n')

// Le build reste statique. Le serveur de développement et la prévisualisation
// Node acceptent aussi les escouades. Le module serveur ne part pas au navigateur.
async function enableCoop(server) {
  if (!server.httpServer) return
  const { attachSquads } = await import('./scripts/squad-server.mjs')
  attachSquads(server.httpServer)
}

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
    plugins: [
      {
        name: 'massilia-coop',
        apply: 'serve',
        configureServer: enableCoop,
        configurePreviewServer: enableCoop,
      },
      ...(web ? [] : [viteSingleFile()]),
    ],
    build: {
      outDir: web ? 'dist-web' : 'dist',
      target: 'es2022',
      cssCodeSplit: false,
      ...(web ? { assetsInlineLimit: 0, chunkSizeWarningLimit: 700 } : {}),
    },
  }
})
