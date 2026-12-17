import { build } from 'esbuild'
import fs from 'node:fs'

const common = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  outdir: 'dist-electron',
  sourcemap: true,
  external: ['electron', 'sharp'],
  logLevel: 'info',
}

await fs.promises.mkdir('dist-electron', { recursive: true })
await fs.promises.writeFile(
  'dist-electron/package.json',
  JSON.stringify({ type: 'commonjs' }, null, 2) + '\n',
)

await Promise.all([
  build({
    ...common,
    entryPoints: ['electron/main.ts'],
    format: 'cjs',
  }),
  build({
    ...common,
    entryPoints: ['electron/preload.ts'],
    format: 'cjs',
  }),
])
