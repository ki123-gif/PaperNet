import { expect, test } from 'vitest'
import { analyze, computers, decode, edit, encode, history, preset, presets, revise, type Network, type Side } from '../src/network'

test('all 1,296 two-host configurations match the VLAN and trunk truth table', () => {
  let cases = 0
  for (const a of [-1,0,1] as Side[]) for (const b of [-1,0,1] as Side[]) {
    for (const g of [0,1,2]) for (const h of [0,1,2]) {
      for (const linked of [true,false]) for (let allowed=0;allowed<8;allowed++) {
        const n:Network = { ports:[null,{side:a,group:g},null,null,{side:b,group:h}], sender:1, linked, allowed }
        const hears = a>=0 && b>=0 && g===h &&
          (a===b || (linked && Math.floor(allowed/(2**g))%2===1))
        const result=analyze(n)
        expect(result.recipients).toEqual(hears?[4]:[])
        expect(analyze({...n,sender:4}).recipients).toEqual(hears?[1]:[])
        expect(result.hops.slice(1).flatMap(hop=>hop.to)).toEqual(result.recipients)
        expect(decode(encode(n))?.network).toEqual(n)
        cases++
      }
    }
  }
  expect(cases).toBe(1296)
})

test('a blocked trunk keeps local receivers and explains every outcome separately', () => {
  const base=preset(1)
  const r=analyze(base)
  expect(r.results.map(x=>x.reason)).toEqual(['sender','local','blocked','otherVlan'])
  expect(r.hops.map(h=>h.kind)).toEqual(['ingress','local','trunk'])
  const open=edit(base,{type:'permit',group:0})
  expect(analyze(open).recipients).toEqual([1,2])
  expect(analyze(open).hops[3]).toEqual({kind:'remote',to:[2]})
  expect(analyze(edit(open,{type:'link'})).results[2].reason).toBe('linkDown')
  expect(analyze(edit(open,{type:'connect',id:2,side:-1})).results[2].reason).toBe('unplugged')
  expect(analyze(preset(3)).hops).toEqual([])
  expect(analyze(preset(3)).results.every(r=>r.reason==='offline')).toBe(true)
})

test('removal preserves other slots and assigns a connected sender, two to five PCs only', () => {
  const old=preset(0)
  const full=edit(old,{type:'add',side:1})
  expect(computers(full)).toEqual([0,1,2,3,4])
  expect(edit(full,{type:'add',side:0})).toBe(full)
  const n=edit(edit(full,{type:'connect',id:1,side:-1}),{type:'remove',id:0})
  expect(n.sender).toBe(2)
  expect(computers(n)).toEqual([1,2,3,4])
  expect(edit(n,{type:'add',side:0}).ports[0]).toEqual({side:0,group:0})
  expect(edit(n,{type:'sendFrom',id:0})).toBe(n)
  expect(edit(n,{type:'permit',group:3})).toBe(n)
  expect(encode(old)).toBe(presets[0].code)
  const two=preset(3)
  expect(edit(two,{type:'remove',id:1})).toBe(two)
})

test('a code preserves only a valid network and a quiz flag', () => {
  presets.forEach((p,i)=>{
    expect(encode(preset(i))).toBe(p.code)
    if(i!==3)expect(decode(encode(preset(i),true).toLowerCase())).toEqual({network:preset(i),quiz:true})
  })
  for(const invalid of ['PN1-LA-17-00000','PN1-LA-17-10000','PN1-QB-03-78000','PN1-QE-13-12450',
    'PN1-QA-18-12450','PN1-QA-21-12450','PN2-LA-13-12450','PN1-LA-13-124500','PN1-LA-13-12450?x',
    'PN1-LA-13-1e450','not a lab','x'.repeat(100)]) expect(decode(invalid)).toBeNull()
})

test('undo, redo, branch after undo and bound the history to 50 edits', () => {
  const h=history(preset(0))
  expect(revise(h,'undo')).toBe(h)
  expect(revise(h,preset(0))).toBe(h)
  const next=revise(h,preset(1))
  const back=revise(next,'undo')
  expect(back.now).toBe(h.now)
  expect(revise(back,'redo').now).toBe(next.now)
  expect(revise(back,preset(2)).future).toEqual([])
  let state=next
  for(let i=0;i<60;i++) state=revise(state,edit(state.now,{type:'link'}))
  expect(state.past).toHaveLength(50)
})
