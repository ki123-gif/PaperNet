import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { devLinks } from './tools/dev-links.mjs'
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [devLinks,viteSingleFile()],
  build: {
    target: 'es2022', cssCodeSplit: false, reportCompressedSize: false,
    ...(['field', 'report', 'home', 'ar', 'free'].includes(mode) && { outDir: 'dist/' + mode, rollupOptions: { input: mode + '.html' } }),
  },
}))
