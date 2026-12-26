// Offline facilitator tool. Only read CSVs directly inside the requested folder.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { summarize } from '../src/report.ts'
export { readTrial, summarize } from '../src/report.ts'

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
    console.log(`后测转为全对 ${s.gained}，后测未保持全对 ${s.lost}，两次全对 ${s.both}，两次均未全对 ${s.neither}。`)
    const d = s.difficulty
    console.log(`困惑点　接收方 ${d.broadcast}，端口 ${d.move}，解释 ${d.explain}，操作 ${d.controls}，无困难 ${d.none}，跳过 ${d.unanswered}。`)
    console.log('请人工核对每人一份、练习时长和口头解释。此汇总仅描述所选记录。')
  } catch (error) {
    console.error(error.code ? '无法读取所选目录或其中的文件。' : error.message)
    process.exitCode = 1
  }
}
