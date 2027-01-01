// Only include reviewed, public-facing files. Never copy the release folder wholesale.
import { createHash } from 'node:crypto'
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = name => readFileSync(join(root, name))
const { version, walkthroughVersion } = JSON.parse(read('app/package.json'))
const files = new Map()
for (const name of [
  'index.html', 'PaperNet-Free.html', 'PaperNet-AR.html', 'PaperNet-Lab.html', 'PaperNet-Self-Check.html', 'PaperNet-Field.html', 'PaperNet-Report.html',
  'PaperNet-Cards.pdf', 'PaperNet-Showcase.mp4', 'PaperNet-Showcase.en.srt',
]) {
  const bytes = read('release/' + name)
  if (!bytes.length) throw new Error('Empty release file ' + name)
  files.set(name, bytes)
}
for (const [name, build] of [['index.html', 'home/home.html'], ['PaperNet-Free.html', 'free/free.html'], ['PaperNet-AR.html', 'ar/ar.html'], ['PaperNet-Lab.html', 'index.html'], ['PaperNet-Field.html', 'field/field.html'], ['PaperNet-Report.html', 'report/report.html']]) {
  const file = files.get(name)
  if (!file.equals(read('app/dist/' + build))) throw new Error('Review the changed build before packaging ' + name)
  if (!file.includes('<!-- Bundled software licenses')) throw new Error('Missing license notices in ' + name)
}
if (!files.get('PaperNet-Self-Check.html').includes('./PaperNet-Lab.html#self-check'))
  throw new Error('Broken self-check entry')
if (!files.get('PaperNet-Cards.pdf').subarray(0, 5).equals(Buffer.from('%PDF-')))
  throw new Error('Invalid card sheet')
if (!files.get('PaperNet-Showcase.mp4').subarray(4, 8).equals(Buffer.from('ftyp')))
  throw new Error('Invalid demo file')
if (!files.get('PaperNet-Showcase.en.srt').includes('ChatGPT') || !files.get('PaperNet-Showcase.en.srt').includes('00:02:30,000'))
  throw new Error('Review the 150-second caption track')

const captions = files.get('PaperNet-Showcase.en.srt').toString().split(/\r?\n/)
if (!captions[1]?.startsWith('00:00:00,000') || !captions[2]?.includes('College/University division'))
  throw new Error('Review the division in the first cue and on the video title card')
const home = files.get('index.html').toString()
for (const link of home.matchAll(/href="\.\/([^"#]+)(?:#[^"]*)?"/g)) {
  if (!files.has(link[1])) throw new Error('Missing offline asset ' + link[1])
}
for (const path of ['PaperNet-Free.html', 'PaperNet-AR.html', 'PaperNet-Lab.html#campus', 'PaperNet-Lab.html#self-check', 'PaperNet-Lab.html#camera',
                    'PaperNet-Field.html', 'PaperNet-Report.html', 'PaperNet-Showcase.mp4']) {
  if (!home.includes('./' + path)) throw new Error('Missing entry ' + path)
}
const ar = files.get('PaperNet-AR.html').toString()
for (const path of ['index.html', 'PaperNet-Cards.pdf', 'PaperNet-Lab.html#camera']) {
  if (!ar.includes('./' + path)) throw new Error('Missing AR entry ' + path)
}
const free = files.get('PaperNet-Free.html').toString()
for (const path of ['index.html', 'PaperNet-Lab.html', 'PaperNet-AR.html']) {
  if (!free.includes('./' + path)) throw new Error('Missing free lab entry ' + path)
}
if (!walkthroughVersion) throw new Error('Specify the actual recorded version')
const parent = join(root, 'work', 'reviews')
mkdirSync(parent, { recursive: true })
const dir = join(mkdtempSync(join(parent, 'candidate-')), 'PaperNet')
mkdirSync(dir)
const manifest = { version, walkthroughVersion, files: [] }
for (const [name, bytes] of files) {
  writeFileSync(join(dir, name), bytes)
  manifest.files.push({ name, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') })
}
writeFileSync(join(dir, 'version.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log(dir)

// Serve only the allowlisted package, never the release directory or its private notes.
if (process.argv.includes('--serve')) {
  const port = Number(process.argv.find(arg => arg.startsWith('--port='))?.slice(7) ?? 4196)
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid local preview port')
  const { preview } = await import('vite')
  const server = await preview({
    configFile: false,
    root: join(dir, '..'),
    build: { outDir: dir },
    appType: 'mpa',
    preview: { host: '127.0.0.1', port, strictPort: true },
  })
  server.printUrls()
}
