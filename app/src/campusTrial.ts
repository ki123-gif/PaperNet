import { compareMove, ids, members, recipients, solved, transition, type Action, type Game } from './engine'

// Keep the proposal out of the reducer until the student explicitly applies it.
// A valid sender view is only one piece of the puzzle. Check the whole network too.
export function previewCampusMove({ p, phase, c }: Game, action: Action) {
  if (p.kind !== 'campus' || phase !== 'edit') return null
  const next = transition(p, c, action)
  if (!next) return null
  const { beforeRecipients, afterRecipients } = compareMove(c, next, p.source)
  const expected = recipients(p.target, p.source)
  const rows = ids(c.length).filter(i => i !== p.source).map(port => ({
    port,
    before: beforeRecipients.includes(port),
    after: afterRecipients.includes(port),
    wanted: expected.includes(port),
  }))
  const addedUnexpected = rows.filter(r => !r.before && r.after && !r.wanted).map(r => r.port)
  // A new receiver may have a teammate elsewhere. Let students compare the two
  // orders before committing either move. No suggested move bypasses the engine.
  const port = action.port === p.source && addedUnexpected.length === 1 ? addedUnexpected[0] : undefined
  const peer = port === undefined ? undefined :
    members(p.target, p.target[port]).find(i => c[i] !== c[port])
  const alternate = port === undefined || peer === undefined ? null : { port, to: c[peer] }
  return {
    rows,
    alternative: alternate && transition(p, c, alternate) ? alternate : null,
    senderVlan: next[p.source],
    addedUnexpected,
    stillUnexpected: rows.filter(r => r.before && r.after && !r.wanted).map(r => r.port),
    missing: rows.filter(r => !r.after && r.wanted).map(r => r.port),
    complete: solved(p, next),
  }
}
