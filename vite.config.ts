import { defineConfig } from 'vite';

export default defineConfig({
  base: '/lander/',
  build: {
    target: 'ES2022',
    outDir: 'dist',
  },
});
