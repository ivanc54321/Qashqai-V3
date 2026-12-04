import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/api/bbc-rms': {
        target: 'https://rms.api.bbc.co.uk',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/bbc-rms/, ''),
      },
    },
  },
  preview: {
    proxy: {
      '/api/bbc-rms': {
        target: 'https://rms.api.bbc.co.uk',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/bbc-rms/, ''),
      },
    },
  },
})
