import { defineConfig } from 'vite'
import pages from '@hono/vite-cloudflare-pages'

export default defineConfig(({ mode }) => {
  return {
    plugins: [pages()],
    build: {
      outDir: 'dist',
      minify: true,
      rollupOptions: {
        output: { manualChunks: undefined }
      }
    },
    server: { port: 5173 }
  }
})
