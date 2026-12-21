import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs/promises'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const targets = [
  {
    src: 'public/icon.svg',
    outputs: [
      { file: 'public/icon-192.png', size: 192 },
      { file: 'public/icon-512.png', size: 512 },
      { file: 'public/apple-touch-icon.png', size: 180 },
    ],
  },
  {
    src: 'public/icon-maskable.svg',
    outputs: [{ file: 'public/icon-maskable-512.png', size: 512 }],
  },
]

for (const target of targets) {
  const input = path.join(root, target.src)
  await fs.access(input)
  for (const out of target.outputs) {
    const output = path.join(root, out.file)
    await sharp(input, { density: 384 })
      .resize(out.size, out.size)
      .png()
      .toFile(output)
    console.log(`generated ${out.file} (${out.size}x${out.size})`)
  }
}
