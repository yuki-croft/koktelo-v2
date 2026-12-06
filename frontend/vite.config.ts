import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'KOKTELO_')
  const api = { '/api': { target: env.KOKTELO_API_TARGET || 'http://localhost:8080' } }

  // mode=cors: 프록시 대신 API를 직접 부르는 교차 출처(CORS) 시연. 페이지와 같은 호스트(127.0.0.1)를 써야 쿠키가 같은 사이트로 간다.
  const corsDemo = mode === 'cors'
  return {
    plugins: [react()],
    define: corsDemo
      ? { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(env.KOKTELO_CORS_API_ORIGIN || 'http://127.0.0.1:8080') }
      : {},
    server: { host: '127.0.0.1', port: 3200, proxy: api },
    preview: { host: '127.0.0.1', port: 4200, proxy: api },
  }
})
