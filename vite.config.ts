import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the site works under any GitHub Pages repository subpath.
export default defineConfig({ base: './', plugins: [react()] });
