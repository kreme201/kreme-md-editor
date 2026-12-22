import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

function emitStylesCss(): Plugin {
  return {
    name: 'kreme-emit-styles-css',
    generateBundle() {
      const css = readFileSync(resolve(__dirname, 'src/styles/editor.css'), 'utf-8');
      this.emitFile({
        type: 'asset',
        fileName: 'styles.css',
        source: css,
      });
    },
  };
}

export default defineConfig(({ command }) => {
  if (command === 'serve') {
    return {
      root: resolve(__dirname, 'demo'),
      resolve: {
        alias: {
          'kreme-md-editor/styles.css': resolve(__dirname, 'src/styles/editor.css'),
          'kreme-md-editor/web-component': resolve(__dirname, 'src/web-component.ts'),
          'kreme-md-editor/react': resolve(__dirname, 'src/react.ts'),
          'kreme-md-editor/vue': resolve(__dirname, 'src/vue.ts'),
          'kreme-md-editor': resolve(__dirname, 'src/index.ts'),
        },
      },
      server: {
        port: 5173,
      },
    };
  }

  return {
    plugins: [emitStylesCss()],
    build: {
      lib: {
        entry: {
          index: resolve(__dirname, 'src/index.ts'),
          'web-component': resolve(__dirname, 'src/web-component.ts'),
          react: resolve(__dirname, 'src/react.ts'),
          vue: resolve(__dirname, 'src/vue.ts'),
        },
        formats: ['es', 'cjs'],
        fileName: (format, entryName) =>
          format === 'es' ? `${entryName}.js` : `${entryName}.cjs`,
      },
      rollupOptions: {
        external: ['react', 'react/jsx-runtime', 'vue'],
        output: {
          assetFileNames: (assetInfo) => {
            if (assetInfo.names?.some((n) => n.endsWith('.css'))) {
              return 'styles.css';
            }
            return '[name][extname]';
          },
        },
      },
      cssCodeSplit: false,
      sourcemap: true,
      emptyOutDir: true,
    },
  };
});
