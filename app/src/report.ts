import { name, names } from './engine.ts'
import { assess, choices, difficulties, forms, otherForm, studyCsv, type Difficulty } from './study.ts'

function check(condition: unknown): asserts condition {
  if (!condition) throw new Error('请使用未编辑的 PaperNet 自测 CSV，核对题序、作答、得分和用时。')
}
function integer(value: string) {
  const n = Number(value)
  check(Number.isSafeInteger(n) && n >= 0)
  return n
}

export function readTrial(text: string) {
  const input = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trimEnd()
  const lines = input.split('\n')
  check(lines.length === 2)
  const row = lines[1].split(',')
  const difficulty = row[19] as Difficulty
  check(row.length === 20 && difficulties.includes(difficulty))
  function attempt(offset: number) {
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

function median(seconds: number[]) {
  const sorted = [...seconds].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function summarize(files: string[]) {
  if (!files.length) throw new Error('目录中没有 CSV，未生成统计。')
  const trials = files.map((text, i) => {
    try {
      return readTrial(text)
    } catch (error) {
      throw new Error(`第 ${i + 1} 份文件无法核验。${error instanceof Error ? error.message : ''}`)
    }
  })
  const total = trials.length
  const distinct = new Set(trials.map(t => studyCsv(t, t.difficulty))).size
  const stats = (key: 'before' | 'after') => ({
    broadcast: trials.filter(t => t[key].broadcast).length,
    grouping: trials.filter(t => t[key].grouping).length,
    correct: trials.filter(t => t[key].correct).length,
    medianSeconds: median(trials.map(t => t[key].seconds)),
  })
  return {
    total,
    gained: trials.filter(t => !t.before.correct && t.after.correct).length,
    lost: trials.filter(t => t.before.correct && !t.after.correct).length,
    both: trials.filter(t => t.before.correct && t.after.correct).length,
    neither: trials.filter(t => !t.before.correct && !t.after.correct).length,
    identicalRows: total - distinct,
    before: stats('before'), after: stats('after'),
    practiceMedian: median(trials.map(t => t.practice.seconds)),
    hints: trials.filter(t => t.practice.usedHint).length,
    firstI: trials.filter(t => t.before.form === 'I').length,
    difficulty: Object.fromEntries(difficulties.map(d => [d, trials.filter(t => t.difficulty === d).length])),
  }
}
