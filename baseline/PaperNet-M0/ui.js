'use strict'
const $=id=>document.getElementById(id)
const names='ABC',board=$('board'),frame=$('frame'),feed=$('feed')
const ctx=frame.getContext('2d',{willReadFrequently:true})
let state=2,level=0,moves=0,passed=false,stream=null,token=0,ready=true,startCost=1,drag=null
let pos=[],streak=[],sideCount=[],prevTime=0,hold=[]
const instructions='拖动电脑到虚线另一侧，或点一下电脑切换分组。虚线两侧代表两组交换机端口。'
const cards=[0,1,2].map(i=>{
 const card=document.createElement('button')
 card.className='pc'
 card.innerHTML='<svg viewBox="0 0 50 42" fill="none" stroke="currentColor" stroke-width="3.3"><rect x="3" y="3" width="44" height="29" rx="4"/><path d="M25 32v7m-10 0h20"/></svg><b>PC '+names[i]+'</b>'
 board.append(card)
 card.onpointerdown=e=>{
   if(stream||drag||!e.isPrimary||e.button!==0)return
   drag={i,x:e.clientX,y:e.clientY,origin:{...pos[i]},moved:false}
   card.setPointerCapture(e.pointerId)
 }
 card.onpointermove=e=>{
   if(drag?.i!==i||stream||!e.isPrimary)return
   const box=board.getBoundingClientRect()
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true
   if(!drag.moved)return
   pos[i]={x:Math.min(.89,Math.max(.11,drag.origin.x+(e.clientX-drag.x)/box.width)),y:Math.min(.84,Math.max(.21,drag.origin.y+(e.clientY-drag.y)/box.height))}
   draw()
 }
 card.onpointerup=e=>{
   if(drag?.i!==i||stream||!e.isPrimary)return
   const dest=drag.moved?Number(pos[i].x>=.5):1-segment(state,i)
   drag=null;place(i,dest)
 }
 card.onlostpointercapture=()=>{if(drag?.i===i){pos[i]=drag.origin;drag=null;draw()}}
 card.onclick=e=>{if(!stream&&e.detail===0)place(i,1-segment(state,i))}
 let svg='<svg viewBox="0 0 6 6" shape-rendering="crispEdges"><rect width="6" height="6" fill="black"/>'
 for(let y=0;y<6;y++)for(let x=0;x<6;x++)if(cell(i,x,y))svg+='<rect fill="white" x="'+x+'" y="'+y+'" width="1" height="1"/>'
 $('prints').insertAdjacentHTML('beforeend','<div class="paper">'+svg+'</svg>PC '+names[i]+'</div>')
 return card
})
function invalidate(){
 passed=false
 $('feedback').textContent='先判断哪两台电脑能互通，再验证你的选择。'
 $('feedback').className=''
}
function place(i,v){
 if(v!==segment(state,i)){state^=1<<i;moves++;invalidate()}
 pos[i].x=v?.77:.23
 const others=pos.filter((_,j)=>j!==i&&segment(state,j)===v)
 pos[i].y=[.28,.53,.78].sort((a,b)=>Math.abs(a-pos[i].y)-Math.abs(b-pos[i].y)).find(y=>others.every(o=>Math.abs(o.y-y)>.19))??.78
 draw()
}
function draw(){
 let wires=''
 cards.forEach((el,i)=>{
   const {x,y}=pos[i],v=segment(state,i)
   const tracked=!stream||streak[i]>=3
   el.hidden=!tracked;el.disabled=!!stream
   el.style.left=x*100+'%';el.style.top=y*100+'%';el.dataset.v=v
   el.setAttribute('aria-label','电脑 '+names[i]+'，VLAN '+(v?20:10)+'，切换分组')
   if(!tracked)return
   const color=v?'#0c967c':'#416cec'
   const d='M500 300 Q'+(x*1000)+' 300 '+x*1000+' '+y*600
   wires+='<path d="'+d+'" stroke="'+color+'" stroke-width="4" fill="none" vector-effect="non-scaling-stroke"/><circle r="7" fill="white" stroke="'+color+'" stroke-width="3"><animateMotion path="'+d+'" dur="2.5s" repeatCount="indefinite"/></circle>'
 })
 if(wires!==draw.last){$('lines').innerHTML=wires;draw.last=wires}
 const joined=links(state)
 $('level').textContent='CHALLENGE  0'+(level+1)+' / 03'
 $('goal').textContent=names[pairs[level][0]]+'、'+names[pairs[level][1]]+' 互通，隔离 '+names[3-pairs[level][0]-pairs[level][1]]
 $('checks').innerHTML=pairs.map(([a,b],i)=>'<div class="row check"><b>'+names[a]+' ↔ '+names[b]+'</b><span class="'+(!ready?'':joined[i]===(i===level)?'yes':'no')+'">'+(!ready?'待确认':(joined[i]===(i===level)?'✓ ':'× ')+(joined[i]?'互通':'隔离'))+'</span></div>').join('')
 $('count').textContent=ready?'已移动 '+moves+' 次 · 最少 '+startCost+' 次':'等待稳定识别'
 $('status').textContent=stream?'已识别 '+streak.filter(x=>x>=3).length+' / 3 张':'虚拟桌面'
 $('verify').disabled=!ready
 $('verify').textContent=passed?(level===2?'再玩一轮 ↻':'下一题 →'):'验证配置 →'
}
function reset(){
 drag=null;state=[2,4,2][level];moves=0;ready=!stream
 startCost=stream?null:shortest(state,level).length
 pos=[0,1,2].map(i=>({x:segment(state,i) ? .77 : .23,y:.53}))
 // Keep the upper and lower slots deterministic, even when all three cards move.
 let left=0;pos.forEach(p=>{if(p.x<.5)p.y=left++ ? .78 : .28})
 streak=[0,0,0];sideCount=[0,0,0];hold=[0,0,0]
 invalidate();$('hint').textContent=stream?'让三张卡完整入镜并远离中线。画面左侧为 VLAN 10，右侧为 VLAN 20。':instructions
 draw()
}
$('verify').onclick=()=>{
 if(!ready)return
 if(passed){level=(level+1)%3;reset();return}
 const path=shortest(state,level)
 passed=!path.length
 $('feedback').className=passed?'yes':'no'
 $('feedback').textContent=passed?
 (moves===startCost?'最少步数达成！':'验证通过！')+' 同一 VLAN 的两台电脑可以互通，第三台已隔离。':
 '还差一步。试着把 '+names[path[0]]+' 移到 VLAN '+(segment(state,path[0])?10:20)+'，再看三组关系。'
 draw()
}
$('reset').onclick=reset
$('print').onclick=()=>window.print()
function endCamera(message){
 token++
 if(stream)stream.getTracks().forEach(t=>t.stop())
 stream=null;feed.srcObject=null
 frame.hidden=true;frame.width=1;board.classList.remove('live')
 board.style.aspectRatio=''
 $('cam').disabled=false;$('cam').textContent='开启摄像头'
 $('virtual').setAttribute('aria-pressed','true');$('cam').setAttribute('aria-pressed','false')
 reset()
 if(message)$('hint').textContent=message
}
$('virtual').onclick=()=>endCamera()
window.addEventListener('pagehide',()=>endCamera())
function capture(time,id){
 if(!stream||id!==token)return
 if(feed.readyState>=2&&time-prevTime>80){
   prevTime=time
   ctx.drawImage(feed,0,0,frame.width,frame.height)
   const points=detect(ctx.getImageData(0,0,frame.width,frame.height))
   let updated=false
   points.forEach((p,i)=>{
     if(!p){
       if(++hold[i]>2)streak[i]=0
       sideCount[i]=0;return
     }
     hold[i]=0
     const alpha=streak[i] ? .55 : 1
     pos[i]={x:pos[i].x*(1-alpha)+p.x*alpha,y:pos[i].y*(1-alpha)+p.y*alpha}
     streak[i]++
     if(Math.abs(p.x-.5)<.04){sideCount[i]=0;return}
     const side=Number(p.x>.5)
     if(segment(state,i)!==side){
       if(++sideCount[i]>=3){state^=1<<i;if(startCost!==null)moves++;sideCount[i]=0;updated=true}
     }else sideCount[i]=0
   })
   ready=streak.every((v,i)=>v>=3&&hold[i]===0&&sideCount[i]===0&&Math.abs(pos[i].x-.5)>=.04)
   if(startCost===null&&ready){startCost=shortest(state,level).length;moves=0}
   if(updated)invalidate()
   draw()
 }
 requestAnimationFrame(t=>capture(t,id))
}
$('cam').onclick=async()=>{
 if(stream){endCamera();return}
 const id=++token
 $('cam').disabled=true
 $('hint').textContent='等待相机权限。请准备好三张设备卡。'
 try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('no camera')
   const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:960},height:{ideal:720}}})
   if(id!==token){media.getTracks().forEach(t=>t.stop());return}
   stream=media;feed.srcObject=media;await feed.play()
   if(id!==token)return
   stream.getVideoTracks()[0].onended=()=>{if(token===id)endCamera('摄像头已断开，可以使用虚拟桌面。')}
   frame.width=Math.min(640,feed.videoWidth);frame.height=Math.round(frame.width*feed.videoHeight/feed.videoWidth)
   board.style.aspectRatio=frame.width+'/'+frame.height
   frame.hidden=false;board.classList.add('live')
   $('cam').disabled=false;$('cam').textContent='关闭摄像头'
   $('virtual').setAttribute('aria-pressed','false');$('cam').setAttribute('aria-pressed','true')
   reset();startCost=null;capture(performance.now(),id)
 }catch(err){if(id===token)endCamera('暂时无法使用相机。请检查浏览器授权，或在 HTTPS / localhost 打开。虚拟桌面仍可用。')}
}
reset()


