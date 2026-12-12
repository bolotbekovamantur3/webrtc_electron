import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' — относительные пути, поэтому сайт работает на GitHub Pages
// при любом названии репозитория.
export default defineConfig({
  base: './',
  plugins: [react()],
});
