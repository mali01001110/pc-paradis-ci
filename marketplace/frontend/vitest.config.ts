import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: true,
    include: ['src/**/*.{test,spec}.{ts,tsx}', 'api/**/*.{test,spec}.ts'],
    // api/ is the Vercel serverless layer: server code, so it runs under Node
    // rather than jsdom. Under jsdom its fetch and AbortSignal come from a
    // different realm than Node's and reject each other.
    environmentMatchGlobs: [['api/**', 'node']],
    coverage: {
      reporter: ['text', 'html'],
      thresholds: {
        global: { branches: 70, functions: 70, lines: 70, statements: 70 },
      },
    },
  },
})
