import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Backend runs on 5050 (8000/8080 hit Windows WinError 10013). The dev server
// proxies /api/* to it, so the frontend calls same-origin and there are no CORS
// surprises during the demo.
const API_TARGET = process.env.VITE_API_TARGET || 'http://localhost:5050'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
    },
  },
})
