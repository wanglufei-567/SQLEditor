import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: /^react-sql-editor\/style\.css$/,
        replacement: new URL('../../packages/react-sql-editor/src/styles.css', import.meta.url).pathname,
      },
      {
        find: /^react-sql-editor$/,
        replacement: new URL('../../packages/react-sql-editor/src/index.ts', import.meta.url).pathname,
      },
    ],
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react';
          }
          if (id.includes('node_modules/@codemirror') || id.includes('node_modules/@lezer')) {
            return 'codemirror';
          }
          if (id.includes('node_modules/sql-formatter')) {
            return 'sql-formatter';
          }
          return undefined;
        },
      },
    },
  },
});
