#!/usr/bin/env node
/**
 * Slice sprite sheets, key backgrounds from trees,
 * fill interior alpha holes, optimize PNGs, write manifest.json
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
const ALPHA_CUTOFF = 16

/**
 * Per-asset keying config. Trees with light/snowy content MUST use a chroma key
 * (magenta) — never near-white removal, which eats snow and pink highlights.
 */
const TREE_KEYING = {
  'fraser-fir': { mode: 'white', threshold: 248, closeRadius: 2 },
  'snowy-flocked': {
    mode: 'chroma',
    keyColor: [255, 0, 255],
    tolerance: 72,
    closeRadius: 5,
    stripFringe: true,
  },
  'pencil-pine': { mode: 'white', threshold: 248, closeRadius: 2 },
  // Pink foliage is near-magenta — do NOT strip fringe by magenta bias.
  'pink-tinsel': { mode: 'chroma', keyColor: [255, 0, 255], tolerance: 55, closeRadius: 4 },
  'charlie-brown': { mode: 'white', threshold: 248, closeRadius: 2 },
}

function colorDist(r, g, b, key) {
  const dr = r - key[0]
  const dg = g - key[1]
  const db = b - key[2]
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

/** Soft near-white key (legacy sheets / non-snowy trees). */
function applyWhiteKey(data, { threshold = WHITE_THRESHOLD } = {}) {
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
}

/** Hard chroma key — only removes the key color, never snow/highlights. */
function applyChromaKey(data, { keyColor = [255, 0, 255], tolerance = 70 } = {}) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const d = colorDist(r, g, b, keyColor)
    // Also catch saturated magenta-ish pixels (high R&B, very low G).
    const magentaBias = (r + b) / 2 - g
    const isMagentaFringe = magentaBias > 55 && r > 170 && b > 170 && g < 140

    if (d <= tolerance || isMagentaFringe) {
      // Prefer a hard cut — soft magenta halos look worse than a crisp edge.
      const hard = d < tolerance * 0.75 || isMagentaFringe
      if (hard) {
        data[i] = 0
        data[i + 1] = 0
        data[i + 2] = 0
        data[i + 3] = 0
      } else {
        const t = d / tolerance
        const alpha = Math.round(Math.min(1, Math.max(0, (t - 0.75) / 0.25)) * 255)
        data[i + 3] = Math.min(data[i + 3], alpha)
        if (alpha < 20) {
          data[i] = 0
          data[i + 1] = 0
          data[i + 2] = 0
          data[i + 3] = 0
        }
      }
    } else if (data[i + 3] > 0 && magentaBias > 18) {
      // Despill magenta / purple fringe into snow or needles.
      const spill = Math.min(1, (magentaBias - 18) / 50)
      const lum = (r + g + b) / 3
      if (lum > 170) {
        data[i] = Math.min(255, Math.max(220, Math.round(238 + (r - 238) * (1 - spill) * 0.2)))
        data[i + 1] = Math.min(255, Math.max(228, Math.round(244 + (g - 244) * (1 - spill) * 0.15)))
        data[i + 2] = Math.min(255, Math.max(235, Math.round(250 + (b - 250) * (1 - spill) * 0.15)))
        data[i + 3] = 255
      } else {
        // Pull toward dark needle green, kill purple cast
        const nr = Math.round(r * (1 - spill * 0.55) + 40 * spill * 0.55)
        const ng = Math.round(g * (1 - spill * 0.25) + Math.max(g, 90) * spill * 0.35)
        const nb = Math.round(b * (1 - spill * 0.55) + 45 * spill * 0.55)
        data[i] = nr
        data[i + 1] = ng
        data[i + 2] = nb
      }
    }
  }
}

function dilateMask(src, width, height, radius) {
  const out = new Uint8Array(src.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let on = 0
      for (let dy = -radius; dy <= radius && !on; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          if (src[ny * width + nx]) {
            on = 1
            break
          }
        }
      }
      out[y * width + x] = on
    }
  }
  return out
}

function erodeMask(src, width, height, radius) {
  const out = new Uint8Array(src.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let on = 1
      for (let dy = -radius; dy <= radius && on; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
            on = 0
            break
          }
          if (!src[ny * width + nx]) {
            on = 0
            break
          }
        }
      }
      out[y * width + x] = on
    }
  }
  return out
}

/**
 * Fill transparent pixels inside the tree silhouette.
 * Uses morphological closing so pinholes that still connect to the border
 * through thin needle cracks are sealed. True outer branch gaps (outside the
 * closed silhouette) stay transparent.
 */
export function fillInteriorHoles(data, width, height, { closeRadius = 3 } = {}) {
  const n = width * height
  const opaque = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    opaque[i] = data[i * 4 + 3] >= ALPHA_CUTOFF ? 1 : 0
  }

  // Close small gaps so silhouette becomes a solid body.
  const closed = erodeMask(dilateMask(opaque, width, height, closeRadius), width, height, closeRadius)

  // Exterior of the CLOSED mask (reachable transparency from borders).
  const exterior = new Uint8Array(n)
  const stack = []
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return
    const i = y * width + x
    if (closed[i] || exterior[i]) return
    exterior[i] = 1
    stack.push(i)
  }
  for (let x = 0; x < width; x++) {
    push(x, 0)
    push(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    push(0, y)
    push(width - 1, y)
  }
  while (stack.length) {
    const i = stack.pop()
    const x = i % width
    const y = (i / width) | 0
    push(x + 1, y)
    push(x - 1, y)
    push(x, y + 1)
    push(x, y - 1)
  }

  let filled = 0
  for (let i = 0; i < n; i++) {
    // Inside closed silhouette but currently transparent → fill.
    if (exterior[i] || opaque[i]) continue
    if (!closed[i] && data[i * 4 + 3] >= ALPHA_CUTOFF) continue
    if (exterior[i]) continue
    // Must be inside closed body
    if (!closed[i]) continue

    const startX = i % width
    const startY = (i / width) | 0
    const seen = new Set([i])
    const q = [[startX, startY]]
    let found = null
    while (q.length && !found) {
      const [x, y] = q.shift()
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
        const ni = ny * width + nx
        if (seen.has(ni)) continue
        seen.add(ni)
        if (data[ni * 4 + 3] >= ALPHA_CUTOFF) {
          found = ni
          break
        }
        q.push([nx, ny])
      }
      if (seen.size > 4000) break
    }
    const o = i * 4
    if (found != null) {
      const s = found * 4
      data[o] = data[s]
      data[o + 1] = data[s + 1]
      data[o + 2] = data[s + 2]
      data[o + 3] = 255
    } else {
      data[o] = 35
      data[o + 1] = 85
      data[o + 2] = 45
      data[o + 3] = 255
    }
    filled++
  }
  return filled
}

/** Drop leftover chroma fringe on the silhouette edge. */
function stripChromaFringe(data, width, height, keyColor = [255, 0, 255]) {
  const n = width * height
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const o = i * 4
      if (data[o + 3] < 16) continue
      let touchesClear = false
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ]) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
          touchesClear = true
          break
        }
        if (data[(ny * width + nx) * 4 + 3] < 16) {
          touchesClear = true
          break
        }
      }
      if (!touchesClear) continue
      const r = data[o]
      const g = data[o + 1]
      const b = data[o + 2]
      const bias = (r + b) / 2 - g
      const d = colorDist(r, g, b, keyColor)
      // Kill obvious magenta/purple fringe pixels on the outline.
      if (bias > 28 || d < 95) {
        data[o] = 0
        data[o + 1] = 0
        data[o + 2] = 0
        data[o + 3] = 0
      }
    }
  }
}

async function keyAndWrite(inputPath, outputPath, keying) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  if (keying.mode === 'chroma') {
    applyChromaKey(data, keying)
    if (keying.stripFringe) {
      stripChromaFringe(data, info.width, info.height, keying.keyColor)
    }
  } else {
    applyWhiteKey(data, keying)
  }

  fillInteriorHoles(data, info.width, info.height, {
    closeRadius: keying.closeRadius ?? 3,
  })

  // Second fringe pass after hole-fill (fill can reintroduce neighbor fringe colors).
  if (keying.mode === 'chroma' && keying.stripFringe) {
    stripChromaFringe(data, info.width, info.height, keying.keyColor)
    // Re-fill in case fringe strip opened tiny edge notches that closed later.
    fillInteriorHoles(data, info.width, info.height, {
      closeRadius: keying.closeRadius ?? 3,
    })
  }

  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png({ compressionLevel: 9, palette: false })
    .toFile(outputPath)

  await sharp(outputPath).trim({ threshold: 10 }).png({ compressionLevel: 9 }).toFile(outputPath + '.tmp')
  fs.renameSync(outputPath + '.tmp', outputPath)
}

/** Legacy name used by decoration sheet slicing (white bg sheets). */
async function removeWhiteBackground(inputPath, outputPath, { threshold = WHITE_THRESHOLD } = {}) {
  await keyAndWrite(inputPath, outputPath, { mode: 'white', threshold })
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
  const keying = TREE_KEYING[name] ?? { mode: 'white', threshold: 248 }
  const input = path.join(rawDir, file)
  if (!fs.existsSync(input)) {
    throw new Error(`Missing raw tree asset: ${input}`)
  }
  await keyAndWrite(input, outFile, keying)
  const m = await sharp(outFile).metadata()
  return {
    name,
    file: path.relative(outRoot, outFile).replaceAll('\\', '/'),
    width: m.width,
    height: m.height,
    defaultScale: 1,
  }
}

/**
 * Fill holes on an already-sliced tree PNG (no re-key). Used when raw source
 * is unavailable but the asset still has interior pinholes.
 */
async function fillTreeFile(name) {
  const outFile = path.join(outRoot, 'trees', `${name}.png`)
  const keying = TREE_KEYING[name] ?? {}
  const { data, info } = await sharp(outFile)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const filled = fillInteriorHoles(data, info.width, info.height, {
    closeRadius: keying.closeRadius ?? 3,
  })
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png({ compressionLevel: 9, palette: false })
    .toFile(outFile)
  console.log(`  filled ${filled} interior holes in ${name}`)
  return filled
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

async function main() {
  const args = new Set(process.argv.slice(2))
  const treesOnly = args.has('--trees-only')
  const fillOnly = args.has('--fill-holes-only')

  if (fillOnly) {
    console.log('Filling interior holes on existing tree PNGs…')
    for (const name of Object.keys(TREE_KEYING)) {
      await fillTreeFile(name)
    }
    return
  }

  const decorations = []
  if (!treesOnly) {
    if (fs.existsSync(path.join(rawDir, 'baubles-sheet.jpg'))) {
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
    } else {
      console.log('Skipping decoration sheets (raw sheets missing)')
    }
  }

  const trees = []
  const treeJobs = [
    ['fraser-fir', 'tree-fraser.jpg'],
    ['snowy-flocked', 'tree-snowy.jpg'],
    ['pencil-pine', 'tree-pencil.jpg'],
    ['pink-tinsel', 'tree-pink.jpg'],
    ['charlie-brown', 'tree-charlie.jpg'],
  ]
  for (const [name, file] of treeJobs) {
    const raw = path.join(rawDir, file)
    if (!fs.existsSync(raw)) {
      console.log(`Raw missing for ${name} — filling holes on existing PNG only`)
      await fillTreeFile(name)
      const m = await sharp(path.join(outRoot, 'trees', `${name}.png`)).metadata()
      trees.push({
        name,
        file: `trees/${name}.png`,
        width: m.width,
        height: m.height,
        defaultScale: 1,
      })
      continue
    }
    console.log(`Processing tree ${name} with keying=${JSON.stringify(TREE_KEYING[name])}`)
    trees.push(await processTree(name, file))
  }

  if (treesOnly) {
    // Update tree entries in existing manifest
    const manifestPath = path.join(outRoot, 'manifest.json')
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    for (const t of trees) {
      const entry = manifest.trees.find((x) => x.name === t.name)
      if (entry) Object.assign(entry, t)
      else manifest.trees.push(t)
    }
    manifest.generatedAt = new Date().toISOString()
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))
    console.log(`Updated ${trees.length} trees in manifest`)
    return
  }

  const backgrounds = []
  if (fs.existsSync(path.join(rawDir, 'bg-cozy.jpg'))) {
    backgrounds.push(await processBackground('cozy-room', 'bg-cozy.jpg'))
    backgrounds.push(await processBackground('snowy-window', 'bg-snowy.jpg'))
  }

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
  if (decorations.length) await writeContactSheet(decorations)
  console.log(
    `Sliced ${decorations.length} decorations, ${trees.length} trees, ${backgrounds.length} backgrounds`,
  )
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
