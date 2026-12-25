// Offline facilitator tool. Only read CSVs directly inside the requested folder.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { name, names } from '../src/engine.ts'
import { assess, choices, difficulties, forms, otherForm, studyCsv } from '../src/study.ts'

function check(condition) {
  if (!condition) throw new Error('请使用未编辑的 PaperNet 0.5 自测 CSV，核对题序、作答、得分和用时。')
}
function integer(value) {
  const n = Number(value)
  check(Number.isSafeInteger(n) && n >= 0)
  return n
}

export function readTrial(text) {
  const input = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trimEnd()
  const lines = input.split('\n')
  check(lines.length === 2)
  const row = lines[1].split(',')
  const difficulty = row[19]
  check(row.length === 20 && difficulties.includes(difficulty))
  function attempt(offset) {
    const form = row[offset]
    check(form === 'I' || form === 'II')
    const p = forms[form]
    const guess = choices(p).find(g => (names(g) || 'none') === row[offset + 2])
    const port = p.start.findIndex((_, i) => name(i) === row[offset + 3])
    check(guess && port >= 0)
    return assess(form, guess, port, integer(row[offset + 1]))
  }
  const before = attempt(0), after = attempt(11)
  const practice = { seconds: integer(row[8]), solved: integer(row[9]), usedHint: row[10] === '1' }
  check(after.form === otherForm(before.form) && practice.solved > 0)
  // Recompute every score and destination with the lab rules, then compare the full export.
  const canonical = studyCsv({ before, practice, after }, difficulty).replace(/\r\n/g, '\n').trimEnd()
  check(canonical === input)
  return { before, practice, after, difficulty }
}

function median(seconds) {
  const sorted = [...seconds].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function summarize(files) {
  if (!files.length) throw new Error('目录中没有 CSV，未生成统计。')
  const trials = files.map((text, i) => {
    try {
      return readTrial(text)
    } catch (error) {
      throw new Error(`第 ${i + 1} 份文件无法核验。${error.message}`)
    }
  })
  const total = trials.length
  const distinct = new Set(trials.map(t => studyCsv(t, t.difficulty))).size
  const stats = key => ({
    correct: trials.filter(t => t[key].correct).length,
    medianSeconds: median(trials.map(t => t[key].seconds)),
  })
  return {
    total, identicalRows: total - distinct,
    before: stats('before'), after: stats('after'),
    practiceMedian: median(trials.map(t => t.practice.seconds)),
    hints: trials.filter(t => t.practice.usedHint).length,
    firstI: trials.filter(t => t.before.form === 'I').length,
    difficulty: Object.fromEntries(difficulties.map(d => [d, trials.filter(t => t.difficulty === d).length])),
  }
}

if (import.meta.main) {
  try {
    const folder = process.argv[2]
    if (!folder || process.argv.length !== 3) throw new Error('用法  npm run study:report -- <本地 CSV 目录>')
    const files = readdirSync(folder, { withFileTypes: true })
      .filter(f => f.isFile() && /\.csv$/i.test(f.name)).map(f => f.name).sort()
    const s = summarize(files.map(f => readFileSync(join(folder, f), 'utf8')))
    if (s.identicalRows) console.warn(`有 ${s.identicalRows} 份记录与其他记录完全相同。已全部计入，请先核对有无重复导出。`)
    console.log(`完整配对记录 ${s.total} 份。题组 I 在前 ${s.firstI} 份，题组 II 在前 ${s.total - s.firstI} 份。`)
    for (const [label, step] of [['前测', s.before], ['后测', s.after]]) {
      console.log(`${label}两项全对 ${step.correct}/${s.total}，用时中位数 ${step.medianSeconds} 秒。`)
    }
    console.log(`练习用时中位数 ${s.practiceMedian} 秒，使用提示 ${s.hints}/${s.total}。`)
    const d = s.difficulty
    console.log(`困惑点　接收方 ${d.broadcast}，端口 ${d.move}，解释 ${d.explain}，操作 ${d.controls}，无困难 ${d.none}，跳过 ${d.unanswered}。`)
    console.log('请人工核对每人一份、练习时长和口头解释。此汇总仅描述所选记录。')
  } catch (error) {
    console.error(error.code ? '无法读取所选目录或其中的文件。' : error.message)
    process.exitCode = 1
  }
}
