/// <reference types="vite/client" />
interface ImportMetaEnv { readonly VITE_FIN_URL: string; readonly VITE_FIN_ANON_KEY: string }
interface ImportMeta { readonly env: ImportMetaEnv }
