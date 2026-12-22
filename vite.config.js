import { defineConfig } from 'vite';
// base relative : le dossier dist/ marche à la racine comme dans un sous-dossier (GitHub Pages).
export default defineConfig({ base: './', worker: { format: 'es' }, build: { chunkSizeWarningLimit: 900 } });
