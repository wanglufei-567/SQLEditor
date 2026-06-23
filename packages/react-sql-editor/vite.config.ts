import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const externalPackages = [
  'react',
  'react-dom',
  'react/jsx-runtime',
  '@codemirror/commands',
  '@codemirror/lang-sql',
  '@codemirror/language',
  '@codemirror/lint',
  '@codemirror/search',
  '@codemirror/state',
  '@codemirror/theme-one-dark',
  '@codemirror/view',
  'sql-formatter',
];

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'ReactSqlEditor',
      formats: ['es', 'cjs'],
      fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
      cssFileName: 'style',
    },
    rollupOptions: {
      external: (id) =>
        externalPackages.some((packageName) => id === packageName || id.startsWith(`${packageName}/`)),
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          'react/jsx-runtime': 'jsxRuntime',
          '@codemirror/state': 'CodeMirrorState',
          '@codemirror/view': 'CodeMirrorView',
          '@codemirror/lint': 'CodeMirrorLint',
          '@codemirror/lang-sql': 'CodeMirrorLangSql',
          'sql-formatter': 'SqlFormatter',
        },
      },
    },
  },
});
