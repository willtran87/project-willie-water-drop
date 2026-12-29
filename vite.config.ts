import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { offline } from './offline/plugin'

export default defineConfig({
  base: '/project-willie-water-drop/',
  plugins: [react(), tailwindcss(), offline()],
  build: {
    // Phaser rarely changes, so returning players can keep their copy when the game is updated
    rollupOptions: { output: { manualChunks: { phaser: ['phaser'] } } },
    chunkSizeWarningLimit: 1600,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './tests/setup.ts',
  },
})
