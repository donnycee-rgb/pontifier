import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * After a build, fills in public/sw.js: a version (so phones pick up the new app)
 * and the list of built files (/assets/...) to save for offline use, so every
 * page opens with no signal, not only the pages visited before.
 */
function offlineShellManifest() {
  let outDir = 'dist'
  return {
    name: 'campaign-hq-offline-shell',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const files = readdirSync(join(outDir, 'assets')).map((f) => `"/assets/${f}"`)
      const swPath = join(outDir, 'sw.js')
      const sw = readFileSync(swPath, 'utf8')
        .replace('__CH_VERSION__', String(Date.now()))
        .split('__CH_PRECACHE__').join(files.join(', '))
      if (sw.includes('__CH_')) throw new Error('sw.js still has a placeholder after the build')
      writeFileSync(swPath, sw)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), offlineShellManifest()],
})
