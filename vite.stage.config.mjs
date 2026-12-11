import { defineConfig } from 'vite'

// The VPS serves HTML at nested routes and mounts SystemJS under /vendor.
export default defineConfig({ base: '/', build: { outDir: 'dist-stage' } })
