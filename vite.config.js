import { defineConfig } from 'vite'

// Default to relative './' so the bundle works at root, on sub-paths, or on Cloud Run.
export default defineConfig(() => ({
  base: process.env.VITE_BASE || './',
  build: {
    target: 'esnext',
    assetsInlineLimit: 0
  },
  server: {
    port: 3000,
    open: true
  }
}))
