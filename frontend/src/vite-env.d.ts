/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 'false'면 MSW를 끄고 실제 백엔드(/api → :8080 프록시)를 호출한다. 기본은 목 API */
  readonly VITE_USE_MOCKS?: 'true' | 'false'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
