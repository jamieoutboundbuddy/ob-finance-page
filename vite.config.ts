import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' so the built files work from any folder or address.
export default defineConfig({ base: './', plugins: [react()], build: { sourcemap: false } })
