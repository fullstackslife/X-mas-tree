import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { execSync } from 'node:child_process'

function resolveBase(): string {
  try {
    const remote = execSync('git remote get-url origin', { encoding: 'utf8' }).trim()
    const match = remote.match(/github\.com[/:][^/]+\/([^/.]+)(?:\.git)?$/i)
    if (match?.[1]) {
      return `/${match[1]}/`
    }
  } catch {
    // fall through
  }
  return './'
}

export default defineConfig({
  base: resolveBase(),
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
