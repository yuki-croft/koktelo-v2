import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 프로토타입 동안 /api/v1/* 는 브라우저의 MSW 서비스 워커가 가로챈다 (ADR-016).
// 2단계에서 VITE_USE_MOCKS=false 로 두면 아래 프록시를 통해 Spring(:8080)으로 간다.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: false },
    },
  },
})
