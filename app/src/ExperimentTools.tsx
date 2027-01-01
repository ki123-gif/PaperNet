import { useEffect, useRef, useState, type ReactNode } from 'react'
import { name, names, vlan } from './engine'
import { analyze, computers, decode, delivered, encode, groups, origin, permits, type Network, type Reason } from './network'

export const trFor = (zh:boolean) => (en:string, cn:string) => zh ? cn : en
export function reasonText(reason:Reason, zh:boolean) {
  const tr=trFor(zh)
  return {
    sender:tr('Ingress port','入口不回送'), offline:tr('Sender unplugged','发送方未接线'),
    unplugged:tr('Unplugged','未接线'), otherVlan:tr('Different VLAN','VLAN 不同'),
    linkDown:tr('Trunk down','互联已断开'), blocked:tr('VLAN not allowed','链路未放行'),
    local:tr('Local delivery','本机转发'), remote:tr('Across trunk','跨交换机转发'),
  }[reason]
}

export function Dialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=ref.current!
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={close}>
    <div className="dialog-head"><h2 id="dialog-title">{title}</h2>
      <button className="plain" aria-label={document.documentElement.lang==='zh-CN'?'关闭':'Close'} onClick={close}>×</button>
    </div>
    {children}
  </dialog>
}

export function Share({net,zh,close,load}:{net:Network;zh:boolean;close:()=>void;load:(n:Network,q:boolean)=>void}) {
  const tr=trFor(zh)
  const [quiz,setQuiz]=useState(false)
  const [input,setInput]=useState('')
  const [status,setStatus]=useState('')
  const [error,setError]=useState(false)
  const code=encode(net,quiz)
  const field=useRef<HTMLInputElement>(null)
  const canLink=location.protocol==='https:' && !['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  const output=canLink?location.origin+location.pathname+'#'+code:code
  async function copy(){
    try {
      await navigator.clipboard.writeText(output)
      setStatus(tr('Copied','已复制'))
    } catch {
      field.current?.select()
      setStatus(tr('Select the text and copy it manually.','请直接复制选中的文字。'))
    }
  }
  return <Dialog title={tr('Share a network','分享实验')} close={close}>
    <p>{tr('The code includes the wiring, VLANs, trunk and sender. It contains no names or history.',
      '实验码只包含接线、VLAN、互联和发送方，不含个人信息或操作历史。')}</p>
    <label className="check"><input type="checkbox" disabled={origin(net).side<0} checked={quiz}
      onChange={e=>{setQuiz(e.target.checked); setStatus('')}}/>{tr('Open as a prediction question','让对方先预测接收方')}</label>
    {origin(net).side<0 && <p>{tr('Connect the sender to create a question.','接好发送方后才能出题。')}</p>}
    <div className="code-row">
      <input ref={field} readOnly data-id="code" aria-label={tr('Experiment code','实验码')} value={output} onFocus={e=>e.target.select()}/>
      <button className="primary" onClick={copy}>{tr('Copy','复制')}</button>
    </div>
    <p role="status">{status||tr('On another device, open the free lab and enter the code below.','在另一台设备打开自由实验，在下方输入实验码即可还原。')}</p>
    <form onSubmit={e=>{
      e.preventDefault()
      const parsed=decode(input.trim().split('#').pop()!)
      if(!parsed){setError(true);return}
      load(parsed.network,parsed.quiz)
      close()
    }}>
      <h3>{tr('Load a code','载入实验码')}</h3>
      <div className="code-row">
        <input data-id="import" autoComplete="off" aria-label={tr('Paste a code','粘贴实验码')} spellCheck={false}
          value={input} maxLength={512} placeholder="PN1-LA-13-12450" onChange={e=>{setInput(e.target.value);setError(false)}}/>
        <button className="primary" type="submit">{tr('Load','载入')}</button>
      </div>
      {error&&<p role="alert">{tr('Invalid code. The current network is unchanged.','实验码无效，已保留当前配置。')}</p>}
    </form>
  </Dialog>
}

export function Matrix({net,zh,close}:{net:Network;zh:boolean;close:()=>void}){
  const tr=trFor(zh)
  const ids=computers(net)
  const [from,setFrom]=useState(net.sender)
  const [dest,setDest]=useState(ids.find(id=>id!==from)!)
  const matrix=ids.map(sender=>analyze({...net,sender}).results)
  const a=net.ports[from]!, b=net.ports[dest]!
  const reason=matrix[ids.indexOf(from)].find(r=>r.id===dest)!.reason
  return <Dialog title={tr('Broadcast matrix','广播矩阵')} close={close}>
    <p>{tr('Read across a row to find each sender’s receivers. Select a pair to see its path.','每一行代表一台发送设备。选择任意一对设备，查看广播路径。')}</p>
    <table className="matrix">
      <thead><tr><th>↓ →</th>{ids.map(i=><th key={i} scope="col">{name(i)}</th>)}</tr></thead>
      <tbody>{matrix.map((row,index)=>{
        const i=ids[index]
        return <tr key={i}><th scope="row">{name(i)}</th>{row.map(({id,reason})=>
          <td key={id}>{i===id?'—':<button className={delivered(reason)?'yes':'no'} aria-pressed={from===i&&dest===id}
            data-pair={name(i)+name(id)} aria-label={name(i)+' → '+name(id)+' · '+reasonText(reason,zh)}
            onClick={()=>{setFrom(i);setDest(id)}}>{delivered(reason)?'✓':'×'}</button>}</td>)}</tr>
      })}</tbody>
    </table>
    <div className="details" data-id="detail">
      <strong>{name(from)} → {name(dest)}　{reasonText(reason,zh)}</strong>
      <p>{name(from)} · {vlan(a.group)}{a.side>=0?' → SW'+(a.side+1):''}
        {reason==='remote'?' → SW'+(b.side+1):''}{delivered(reason)?' → ':'　×　'}{name(dest)} · {vlan(b.group)}
        {b.side>=0&&!delivered(reason)?' (SW'+(b.side+1)+')':''}</p>
      <p>{tr('Allowed VLANs on the trunk','互联放行的 VLAN')}　{net.linked?(groups.filter(g=>permits(net,g)).map(g=>(g+1)*10).join(', ')||tr('None','无')):tr('Link down','链路关闭')}</p>
    </div>
    <p>{tr('This is a Layer 2 simulation. It does not send traffic to a real network.','本实验只模拟二层广播，不会向实际网络发送数据。')}</p>
  </Dialog>
}

export function Comparison({baseline,net,zh,restore,clear}:{baseline:Network;net:Network;zh:boolean;restore:()=>void;clear:()=>void}){
  const tr=trFor(zh)
  const before=analyze(baseline).recipients, after=analyze(net).recipients
  const added=after.filter(i=>!before.includes(i)), lost=before.filter(i=>!after.includes(i))
  const show=(n:Network,ids:number[])=>name(n.sender)+' → '+(origin(n).side<0?tr('Offline','未接线'):names(ids)||tr('None','无人'))
  return <section className="compare" data-id="comparison">
    <div><small>{tr('Saved','已记录')}</small><b>{show(baseline,before)}</b></div>
    <div><small>{tr('Current','当前')}</small><b>{show(net,after)}</b></div>
    <div className="changes">{added.length===0&&lost.length===0?tr('Same receivers','接收方不变'):<>
      {added.length>0&&<b>+ {names(added)}</b>}{lost.length>0&&<b className="loss">− {names(lost)}</b>}</>}</div>
    <button data-id="restore" onClick={restore}>{tr('Restore','还原')}</button><button onClick={clear}>{tr('Clear','清除')}</button>
  </section>
}
