/// <reference types="vite/client" />

interface ViteTypeOptions {
  // Makes ImportMetaEnv strict: unknown keys are type errors.
  strictImportMetaEnv: unknown
}

interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string
  /** request 请求前缀 */
  readonly VITE_BASE_URL: string
  /** 代理地址 */
  readonly VITE_PROXY_URL: string

  readonly VITE_LOGIN_URL: string
  readonly VITE_TOKEN_KEY: string
  readonly VITE_THEME_STORAGE_KEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
