import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  envPrefix: ['VITE_', 'REACT_APP_'],
  plugins: [react()],
  build: {
    outDir: 'dist',
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // Styles are not under test and Sass would only slow the run down.
    css: false,
  },
});
