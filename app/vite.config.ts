import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [viteSingleFile()],
  build: {
    target: 'es2022', cssCodeSplit: false, reportCompressedSize: false,
    ...(mode === 'field' && { outDir: 'dist/field', rollupOptions: { input: 'field.html' } }),
  },
}))
