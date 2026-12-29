import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // relative, so the site works at any address
  test: { include: ['tests/unit/**/*.test.js'] },
})
