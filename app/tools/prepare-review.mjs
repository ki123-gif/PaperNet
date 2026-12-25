// Only include reviewed, public-facing files. Never copy the release folder wholesale.
import { createHash } from 'node:crypto'
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = name => readFileSync(join(root, name))
const { version } = JSON.parse(read('app/package.json'))
const files = new Map()
for (const name of [
  'PaperNet-Lab.html', 'PaperNet-Self-Check.html', 'PaperNet-Field.html',
  'PaperNet-Cards.pdf', 'PaperNet-Walkthrough.mp4', 'PaperNet-Walkthrough.en.srt',
]) {
  const bytes = read('release/' + name)
  if (!bytes.length) throw new Error('Empty release file ' + name)
  files.set(name, bytes)
}
for (const [name, build] of [['PaperNet-Lab.html', 'index.html'], ['PaperNet-Field.html', 'field/field.html']]) {
  const file = files.get(name)
  if (!file.equals(read('app/dist/' + build))) throw new Error('Review the changed build before packaging ' + name)
  if (!file.includes('<!-- Bundled software licenses')) throw new Error('Missing license notices in ' + name)
}
if (!files.get('PaperNet-Self-Check.html').includes('./PaperNet-Lab.html#self-check'))
  throw new Error('Broken self-check entry')
if (!files.get('PaperNet-Cards.pdf').subarray(0, 5).equals(Buffer.from('%PDF-')))
  throw new Error('Invalid card sheet')
if (!files.get('PaperNet-Walkthrough.mp4').subarray(4, 8).equals(Buffer.from('ftyp')))
  throw new Error('Invalid demo file')
if (!files.get('PaperNet-Walkthrough.en.srt').includes('00:02:30,000'))
  throw new Error('Review the 150-second caption track')

files.set('index.html', files.get('PaperNet-Lab.html'))
const parent = join(root, 'work', 'reviews')
mkdirSync(parent, { recursive: true })
const dir = join(mkdtempSync(join(parent, 'candidate-')), 'PaperNet')
mkdirSync(dir)
const manifest = { version, walkthroughVersion: '0.4.0', files: [] }
for (const [name, bytes] of files) {
  writeFileSync(join(dir, name), bytes)
  manifest.files.push({ name, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') })
}
writeFileSync(join(dir, 'version.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log(dir)
