/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API manzili; berilmasa "/api" (dev'da Vite proxy, prod'da shu domen). */
  readonly VITE_API_URL?: string;
}
