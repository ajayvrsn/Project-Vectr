import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  return {
    // The public demo is a standalone bundle that can live under a project URL.
    ...(demo && {
      base: './',
      publicDir: false,
      envDir: false,
      build: { outDir: 'dist-demo' }
    }),
    plugins: [react(), tailwindcss(), demo && {
      name: 'demo-page',
      transformIndexHtml(html) {
        return html.replace('<title>Vectr · Project workspace</title>',
          '<title>Vectr · Interactive demo</title>\n    <meta name="description" content="Try Vectr with sample projects. Move cards, plan a sprint and explore reports without signing up.">');
      }
    }],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', '**/*.sqlite*'] },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
