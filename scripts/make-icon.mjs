import sharp from 'sharp'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const source = path.join(root, 'build', 'icon.svg')
const target = path.join(root, 'build', 'icon.png')

await sharp(source)
  .resize(1024, 1024)
  .png({ compressionLevel: 9 })
  .toFile(target)

console.log(`Wrote ${target}`)
