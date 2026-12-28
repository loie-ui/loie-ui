import { defineConfig } from 'vitest/config'
import { resolve } from 'node:path'
export default defineConfig({
  resolve: {
    alias: {
      '@loie-ui/charts/style.css': resolve('packages/charts/src/style.css'),
      '@loie-ui/charts': resolve('packages/charts/src/index.ts'),
      '@loie-ui/wardrobe/directory': resolve('packages/wardrobe/src/directory.tsx'),
      '@loie-ui/wardrobe': resolve('packages/wardrobe/src/index.ts'),
      '@loie-ui/markdown': resolve('packages/markdown/src/index.ts'),
      '@loie-ui/react': resolve('packages/ui/src/index.ts'),
      '@loie-ui/themes': resolve('packages/themes/src/index.ts'),
      '@loie-ui/characters': resolve('packages/characters/src'),
    },
  },
  test: { environment: 'jsdom', globals: true, include: ['tests/**/*.test.{ts,tsx}'] },
})
