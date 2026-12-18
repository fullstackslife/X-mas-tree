#!/usr/bin/env node
/**
 * Slice sprite sheets, remove near-white backgrounds from trees,
 * optimize PNGs, and write src/assets/manifest.json
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const rawDir = path.join(root, 'src/assets/raw')
const outRoot = path.join(root, 'src/assets')

const WHITE_THRESHOLD = 245
const EDGE_SOFTNESS = 18

async function removeWhiteBackground(inputPath, outputPath, { threshold = WHITE_THRESHOLD } = {}) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const min = Math.min(r, g, b)
    const max = Math.max(r, g, b)
    const isNearWhite = min >= threshold - EDGE_SOFTNESS && max - min < 28
    if (isNearWhite) {
      const over = Math.max(0, min - (threshold - EDGE_SOFTNESS))
      const alpha = Math.max(0, 255 - Math.round((over / EDGE_SOFTNESS) * 255))
      data[i + 3] = Math.min(data[i + 3], alpha)
    }
  }

  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png({ compressionLevel: 9, palette: false })
    .toFile(outputPath)

  // Trim transparent edges for trees/decor
  await sharp(outputPath).trim({ threshold: 10 }).png({ compressionLevel: 9 }).toFile(outputPath + '.tmp')
  fs.renameSync(outputPath + '.tmp', outputPath)
}

async function sliceGrid(inputPath, outDir, names, cols, rows, defaultScale) {
  fs.mkdirSync(outDir, { recursive: true })
  const tmpPng = path.join(outDir, '_sheet.png')
  await removeWhiteBackground(inputPath, tmpPng)

  const meta = await sharp(tmpPng).metadata()
  const cellW = Math.floor(meta.width / cols)
  const cellH = Math.floor(meta.height / rows)
  const entries = []

  for (let i = 0; i < names.length; i++) {
    const name = names[i]
    const col = i % cols
    const row = Math.floor(i / cols)
    const outFile = path.join(outDir, `${name}.png`)
    const left = col * cellW
    const top = row * cellH
    await sharp(tmpPng)
      .extract({ left, top, width: cellW, height: cellH })
      .trim({ threshold: 8 })
      .png({ compressionLevel: 9 })
      .toFile(outFile)

    const m = await sharp(outFile).metadata()
    entries.push({
      name,
      file: path.relative(outRoot, outFile).replaceAll('\\', '/'),
      width: m.width,
      height: m.height,
      defaultScale,
    })
  }

  fs.unlinkSync(tmpPng)
  return entries
}

async function processTree(name, file) {
  const outDir = path.join(outRoot, 'trees')
  fs.mkdirSync(outDir, { recursive: true })
  const outFile = path.join(outDir, `${name}.png`)
  await removeWhiteBackground(path.join(rawDir, file), outFile, { threshold: 248 })
  const m = await sharp(outFile).metadata()
  return {
    name,
    file: path.relative(outRoot, outFile).replaceAll('\\', '/'),
    width: m.width,
    height: m.height,
    defaultScale: 1,
  }
}

async function processBackground(name, file) {
  const outDir = path.join(outRoot, 'backgrounds')
  fs.mkdirSync(outDir, { recursive: true })
  const outFile = path.join(outDir, `${name}.png`)
  await sharp(path.join(rawDir, file))
    .resize({ width: 1280, height: 720, fit: 'cover' })
    .png({ compressionLevel: 9, quality: 80 })
    .toFile(outFile)
  const m = await sharp(outFile).metadata()
  return {
    name,
    file: path.relative(outRoot, outFile).replaceAll('\\', '/'),
    width: m.width,
    height: m.height,
    defaultScale: 1,
  }
}

const baubleNames = [
  'bauble-red',
  'bauble-crimson',
  'bauble-gold',
  'bauble-yellow-gold',
  'bauble-silver',
  'bauble-chrome',
  'bauble-blue',
  'bauble-sky',
  'bauble-pink',
  'bauble-rose',
  'bauble-candy-swirl',
  'bauble-emerald',
]

const specialtyNames = [
  'candy-cane-red',
  'candy-cane-mint',
  'gingerbread-man',
  'gingerbread-star',
  'snowflake-blue',
  'snowflake-white',
  'mini-star-gold',
  'mini-star-silver',
  'heart-red',
  'bell-gold',
  'holly-sprig',
  'pinecone',
]

const extrasNames = [
  'topper-star',
  'topper-angel',
  'topper-bow',
  'garland-gold-tinsel',
  'garland-red-beads',
  'garland-popcorn',
  'present-red',
  'present-green',
  'present-blue',
  'present-brown',
  'present-gold',
  'present-candy',
]

async function main() {
  const decorations = []
  decorations.push(
    ...(await sliceGrid(
      path.join(rawDir, 'baubles-sheet.jpg'),
      path.join(outRoot, 'decorations'),
      baubleNames,
      4,
      3,
      0.55,
    )),
  )
  decorations.push(
    ...(await sliceGrid(
      path.join(rawDir, 'specialty-sheet.jpg'),
      path.join(outRoot, 'decorations'),
      specialtyNames,
      4,
      3,
      0.6,
    )),
  )
  decorations.push(
    ...(await sliceGrid(
      path.join(rawDir, 'extras-sheet.jpg'),
      path.join(outRoot, 'decorations'),
      extrasNames,
      4,
      3,
      0.7,
    )),
  )

  const trees = []
  for (const [name, file] of [
    ['fraser-fir', 'tree-fraser.jpg'],
    ['snowy-flocked', 'tree-snowy.jpg'],
    ['pencil-pine', 'tree-pencil.jpg'],
    ['pink-tinsel', 'tree-pink.jpg'],
    ['charlie-brown', 'tree-charlie.jpg'],
  ]) {
    trees.push(await processTree(name, file))
  }

  const backgrounds = []
  backgrounds.push(await processBackground('cozy-room', 'bg-cozy.jpg'))
  backgrounds.push(await processBackground('snowy-window', 'bg-snowy.jpg'))

  const manifest = {
    generatedAt: new Date().toISOString(),
    decorations,
    trees,
    backgrounds,
    audio: {
      'ornament-pop': 'audio/ornament-pop.mp3',
      'bell-jingle': 'audio/bell-jingle.mp3',
      'light-chime': 'audio/light-chime.mp3',
      'present-thud': 'audio/present-thud.mp3',
      'export-success': 'audio/export-success.mp3',
      'cozy-music': 'audio/cozy-music.mp3',
    },
  }

  fs.writeFileSync(path.join(outRoot, 'manifest.json'), JSON.stringify(manifest, null, 2))

  // Labeled contact sheet so a human can verify name ↔ sprite mapping.
  await writeContactSheet(decorations)

  console.log(
    `Sliced ${decorations.length} decorations, ${trees.length} trees, ${backgrounds.length} backgrounds`,
  )
}

async function writeContactSheet(decorations) {
  const named = decorations.filter((d) => d.file?.startsWith('decorations/'))
  const cols = 4
  const cell = 200
  const labelH = 32
  const rows = Math.ceil(named.length / cols)
  const composites = []

  for (let i = 0; i < named.length; i++) {
    const d = named[i]
    const col = i % cols
    const row = Math.floor(i / cols)
    const left = col * cell
    const top = row * (cell + labelH)
    const imgPath = path.join(outRoot, d.file)
    if (!fs.existsSync(imgPath)) continue
    const img = await sharp(imgPath)
      .resize(cell - 16, cell - 16, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer()
    composites.push({ input: img, left: left + 8, top: top + 4 })
    const svg = Buffer.from(
      `<svg width="${cell}" height="${labelH}"><rect width="100%" height="100%" fill="#1a120c"/><text x="50%" y="55%" text-anchor="middle" dominant-baseline="middle" fill="#fff7e8" font-size="12" font-family="Arial,sans-serif">${d.name}</text></svg>`,
    )
    composites.push({ input: svg, left, top: top + cell - 2 })
  }

  const outDir = path.join(root, 'scripts/out')
  fs.mkdirSync(outDir, { recursive: true })
  const outFile = path.join(outDir, 'decoration-contact-sheet.png')
  await sharp({
    create: {
      width: cols * cell,
      height: rows * (cell + labelH),
      channels: 4,
      background: { r: 26, g: 18, b: 12, alpha: 1 },
    },
  })
    .composite(composites)
    .png()
    .toFile(outFile)
  console.log(`Contact sheet → ${path.relative(root, outFile)}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
