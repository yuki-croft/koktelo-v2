import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'KOKTELO_')
  const api = { '/api': { target: env.KOKTELO_API_TARGET || 'http://localhost:8080' } }

  return {
    plugins: [react()],
    server: { host: '127.0.0.1', port: 3200, proxy: api },
    preview: { host: '127.0.0.1', port: 4200, proxy: api },
  }
})
