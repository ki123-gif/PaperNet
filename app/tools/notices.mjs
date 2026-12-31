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
  process.argv[2] === '--home' ? '../dist/home/home.html' :
  process.argv[2] === '--report' ? '../dist/report/report.html' :
  process.argv[2] === '--field' ? '../dist/field/field.html' : '../dist/index.html',
  import.meta.url,
)
const html = readFileSync(target, 'utf8')
const mark = '<!-- Bundled software licenses'
if (!html.includes(mark)) {
  writeFileSync(target, html.replace('</body>', mark + '\n' + notices + '\n-->\n</body>'))
}
