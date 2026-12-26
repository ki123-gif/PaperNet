import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [viteSingleFile()],
  build: {
    target: 'es2022', cssCodeSplit: false, reportCompressedSize: false,
    ...(['field', 'report'].includes(mode) && { outDir: 'dist/' + mode, rollupOptions: { input: mode + '.html' } }),
  },
}))
