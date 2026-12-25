import { expect, test } from 'vitest'
import { assess, otherForm, studyCsv } from '../src/study'
import { readTrial, summarize } from '../tools/study-report.mjs'

function trial(first, preTime, postTime, hint = false) {
  return studyCsv({
    before: assess(first, [], 1, preTime),
    practice: { seconds: 600, solved: 3, usedHint: hint },
    after: assess(otherForm(first), first === 'I' ? [0] : [2], first === 'I' ? 1 : 0, postTime),
  }, hint ? 'move' : 'unanswered')
}
test('mixed order, LF and BOM, correct counts and both kinds of median', () => {
  const one = trial('I', 100, 8)
  const two = '\uFEFF' + trial('II', 9, 21, true).replaceAll('\r\n', '\n')
  expect(summarize([one, two])).toMatchObject({
    total: 2, identicalRows: 0, firstI: 1, hints: 1, practiceMedian: 600,
    before: { correct: 0, medianSeconds: 54.5 }, after: { correct: 2, medianSeconds: 14.5 },
    difficulty: { move: 1, unanswered: 1 },
  })
  expect(summarize([one, two, trial('II', 22, 31)]).before.medianSeconds).toBe(22)
  expect(summarize([one, one]).identicalRows).toBe(1)
})
test('no partial report for empty, edited, inconsistent or non-paired exports', () => {
  const valid = trial('I', 100, 8)
  expect(() => summarize([])).toThrow()
  for (const bad of [
    '', valid + valid, valid.replace('pre_form', 'id'), valid.replace('100', '-100'),
    valid.replace(',600,3,', ',600,0,'), valid.replace(',II,', ',I,'),
    valid.replace('1,1,1,unanswered', '0,1,1,unanswered'), valid.replace('unanswered', 'free text'),
  ]) {
    expect(() => readTrial(bad)).toThrow()
    expect(() => summarize([valid, bad])).toThrow('第 2 份')
  }
})
