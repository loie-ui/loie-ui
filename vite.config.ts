import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
export default defineConfig({
  plugins: [react()],
  root: 'site',
  base: './',
  resolve: {
    alias: {
      '@loie-ui/charts/style.css': resolve('packages/charts/src/style.css'),
      '@loie-ui/charts': resolve('packages/charts/src/index.ts'),
      '@loie-ui/wardrobe/directory': resolve('packages/wardrobe/src/directory.tsx'),
      '@loie-ui/wardrobe': resolve('packages/wardrobe/src/index.ts'),
      '@loie-ui/markdown': resolve('packages/markdown/src/index.ts'),
      '@loie-ui/characters': resolve('packages/characters/src'),
      '@loie-ui/react': resolve('packages/ui/src/index.ts'),
      '@loie-ui/themes': resolve('packages/themes/src/index.ts'),
    },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-runtime'
          // The two chart routes share these vendor chunks. Loading a form
          // or the landing page does not need either renderer or chart engine.
          if (id.includes('/node_modules/zrender/')) return 'chart-renderer'
          if (id.includes('/node_modules/echarts/')) return 'chart-engine'
          if (id.includes('/packages/ui/src/') || id.includes('/packages/themes/src/')) return 'ui'
          if (id.includes('/site/generated/')) return 'catalog'
        },
      },
    },
  },
  server: { host: '127.0.0.1' },
})
