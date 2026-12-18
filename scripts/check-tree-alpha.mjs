#!/usr/bin/env node
/**
 * Audit tree PNGs for interior alpha holes.
 *
 * Silhouette: flood-fill transparency from image borders inward.
 * Any transparent pixel NOT reachable from the border is an interior hole.
 *
 * Pass: interior holes < 0.5% of silhouette area for every tree, and
 * snowy-flocked has 0 hole components larger than 20 connected pixels.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const treesDir = path.join(root, 'src/assets/trees')
const outDir = path.join(root, 'scripts/out')
const ALPHA_CUTOFF = 16
const MAX_HOLE_PCT = 0.5
const MAX_LARGE_HOLE = 20

function analyze(data, width, height) {
  const n = width * height
  const transparent = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    transparent[i] = data[i * 4 + 3] < ALPHA_CUTOFF ? 1 : 0
  }

  const exterior = new Uint8Array(n)
  const stack = []
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return
    const i = y * width + x
    if (!transparent[i] || exterior[i]) return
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

  const holeMask = new Uint8Array(n)
  let holePixels = 0
  let opaquePixels = 0
  for (let i = 0; i < n; i++) {
    if (!transparent[i]) opaquePixels++
    else if (!exterior[i]) {
      holeMask[i] = 1
      holePixels++
    }
  }

  const visited = new Uint8Array(n)
  const components = []
  for (let i = 0; i < n; i++) {
    if (!holeMask[i] || visited[i]) continue
    let size = 0
    const q = [i]
    visited[i] = 1
    while (q.length) {
      const cur = q.pop()
      size++
      const x = cur % width
      const y = (cur / width) | 0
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
        if (!holeMask[ni] || visited[ni]) continue
        visited[ni] = 1
        q.push(ni)
      }
    }
    components.push(size)
  }

  const silhouette = opaquePixels + holePixels
  const holePct = silhouette > 0 ? (holePixels / silhouette) * 100 : 0
  const largeHoles = components.filter((s) => s > MAX_LARGE_HOLE)

  return {
    width,
    height,
    opaquePixels,
    holePixels,
    silhouette,
    holePct,
    components: components.sort((a, b) => b - a),
    largeHoleCount: largeHoles.length,
    maxComponent: components[0] ?? 0,
    holeMask,
  }
}

async function writeOverlay(name, data, width, height, holeMask) {
  fs.mkdirSync(outDir, { recursive: true })
  const out = Buffer.from(data)
  for (let i = 0; i < holeMask.length; i++) {
    if (!holeMask[i]) continue
    const o = i * 4
    out[o] = 255
    out[o + 1] = 0
    out[o + 2] = 0
    out[o + 3] = 255
  }
  const file = path.join(outDir, `${name}-holes-overlay.png`)
  await sharp(out, { raw: { width, height, channels: 4 } }).png().toFile(file)
  return file
}

async function main() {
  const files = fs
    .readdirSync(treesDir)
    .filter((f) => f.endsWith('.png'))
    .sort()
  if (!files.length) {
    console.error('No tree PNGs found')
    process.exit(1)
  }

  const report = []
  let failed = false

  for (const file of files) {
    const name = file.replace(/\.png$/, '')
    const buf = await sharp(path.join(treesDir, file))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    const { data, info } = buf
    const result = analyze(data, info.width, info.height)
    const overlay = await writeOverlay(name, data, info.width, info.height, result.holeMask)

    report.push({
      name,
      width: info.width,
      height: info.height,
      opaquePixels: result.opaquePixels,
      holePixels: result.holePixels,
      holePct: Number(result.holePct.toFixed(3)),
      components: result.components.slice(0, 10),
      largeHoleCount: result.largeHoleCount,
      maxComponent: result.maxComponent,
      overlay: path.relative(root, overlay),
    })

    const pctFail = result.holePct >= MAX_HOLE_PCT
    const snowyLargeFail = name === 'snowy-flocked' && result.largeHoleCount > 0
    if (pctFail || snowyLargeFail) failed = true

    console.log(
      `${name}: holes=${result.holePixels} (${result.holePct.toFixed(3)}% of silhouette), ` +
        `components=${result.components.length}, max=${result.maxComponent}, large>${MAX_LARGE_HOLE}=${result.largeHoleCount}` +
        (pctFail || snowyLargeFail ? ' FAIL' : ' PASS'),
    )
  }

  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'tree-alpha-report.json'), JSON.stringify(report, null, 2))

  if (failed) {
    console.error(
      `\nFAIL: interior holes must be < ${MAX_HOLE_PCT}% of silhouette; snowy-flocked must have 0 components > ${MAX_LARGE_HOLE}px`,
    )
    process.exit(1)
  }
  console.log('\nPASS: all trees within hole limits')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
