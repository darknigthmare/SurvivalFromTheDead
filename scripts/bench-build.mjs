import { build } from 'vite'
import { resolve } from 'node:path'
// Fix the camera and CSS pixel coordinates independently of the size of
// the host window. Only this diagnostic distribution defines these globals.
await build({
  mode: 'bench',
  define: { innerWidth: '960', innerHeight: '540', devicePixelRatio: '1' },
  build: { outDir: 'dist-bench', rollupOptions: { input: resolve('scripts/bench.html') } },
})
