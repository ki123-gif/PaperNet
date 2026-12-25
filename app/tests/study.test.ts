import { test, expect } from 'vitest'
import { ids, recipients, shortest } from '../src/engine'
import {
  assess, choices, drills, forms, otherForm, studyCsv, VisibleTime,
} from '../src/study'

test('each held-out form accepts exactly one of twelve answers, in either order', () => {
  for (const [form, receiver, port, destination] of [['I', 2, 0, 1], ['II', 0, 1, 0]] as const) {
    const p = forms[form]
    expect(otherForm(form)).not.toBe(form)
    expect(forms[otherForm(form)].source).not.toBe(p.source)
    const answers = choices(p)
    expect(new Set(answers.map(g => g.join())).size).toBe(4)
    expect(answers.flat()).not.toContain(p.source)
    let passed = 0
    for (const choice of answers) {
      for (const move of ids(3)) {
        const a = assess(form, choice, move, 17)
        expect(a.broadcast).toBe(choice.length === 1 && choice[0] === receiver)
        expect(a.grouping).toBe(move === port)
        expect(a.correct).toBe(a.broadcast && a.grouping)
        expect(a.optimal).toEqual({ port, to: destination })
        if (a.correct) passed++
      }
    }
    expect(passed).toBe(1)
  }
})

test('practice excludes both assessed layouts and includes zero, one and two receivers', () => {
  expect(drills.length).toBe(14)
  expect(new Set(drills.map(p => recipients(p.start, p.source).length))).toEqual(new Set([0, 1, 2]))
  for (const p of drills) {
    for (const form of Object.values(forms)) expect(p.start).not.toEqual(form.start)
    expect(shortest(p, p.start)).toHaveLength(1)
  }
})

test('foreground time accumulates fractional seconds across background intervals', () => {
  const clock = new VisibleTime()
  clock.setVisible(false, 5)
  clock.setVisible(true, 100)
  clock.setVisible(true, 350)
  clock.setVisible(false, 800)
  clock.setVisible(false, 900)
  expect(clock.seconds(60800)).toBe(0)
  clock.setVisible(true, 60800)
  expect(clock.seconds(61100)).toBe(1)
  expect(clock.seconds(66000)).toBe(5)
})

test('one anonymous CSV row keeps partial answers separate from complete successes', () => {
  const file = studyCsv({
    before: assess('II', [], 1, 23),
    practice: { seconds: 590, solved: 6, usedHint: true },
    after: assess('I', [2], 0, 14),
  }, 'move')
  const [header, row, end] = file.split('\r\n')
  expect(end).toBe('')
  expect(new Set(header.split(',')).size).toBe(20)
  expect(row).toBe('II,23,none,B,10,0,1,0,590,6,1,I,14,C,A,20,1,1,1,move')
})
