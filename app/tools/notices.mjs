// Keep upstream notices with the HTML when it is distributed by itself.
import { readFileSync, writeFileSync } from 'node:fs'
const packages = ['react', 'react-dom', 'scheduler', 'three']
const notices = packages.map((name) => {
  const base = new URL('../node_modules/' + name + '/', import.meta.url)
  const {version} = JSON.parse(readFileSync(new URL('package.json', base), 'utf8'))
  const license = readFileSync(new URL('LICENSE', base), 'utf8')
  return name + ' ' + version + '\n' + license
}).join('\n')
const target = new URL(
  process.argv[2] === '--free' ? '../dist/free/free.html' :
  process.argv[2] === '--ar' ? '../dist/ar/ar.html' :
  process.argv[2] === '--home' ? '../dist/home/home.html' :
  process.argv[2] === '--report' ? '../dist/report/report.html' :
  process.argv[2] === '--field' ? '../dist/field/field.html' : '../dist/index.html',
  import.meta.url,
)
// Three.js embeds multiline GLSL in the desk bundle. Normalize whitespace
// on blank lines and #if directives, leaving the license text untouched.
const html = readFileSync(target, 'utf8').replace(/^([ \t]*#if[ \t].*\S)?[ \t]+$/gm, '$1')
const mark = '<!-- Bundled software licenses'
if (!html.includes(mark)) {
  writeFileSync(target, html.replace('</body>', mark + '\n' + notices + '\n-->\n</body>'))
}
