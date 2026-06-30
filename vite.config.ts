import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Library build: emits ESM + CJS bundles. `vue` is left external so the
// host app provides its own copy (declared as a peer dependency).
export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'RedeyedCaptchaVue',
      formats: ['es', 'cjs'],
      fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: { vue: 'Vue' },
      },
    },
    sourcemap: true,
  },
});
