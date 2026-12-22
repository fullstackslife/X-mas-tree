import { copyFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
copyFileSync(path.join(root, 'dist', 'index.html'), path.join(root, 'dist', '404.html'))
