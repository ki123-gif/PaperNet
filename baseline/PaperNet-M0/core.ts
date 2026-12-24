// Each bit is one access port: 0 = VLAN 10, 1 = VLAN 20.
// Only a single layer-2 switch; no routing, IP simulation or real network traffic.
type Pair = readonly [number,number]
const pairs:Pair[]=[[0,1],[0,2],[1,2]]
function segment(state:number,i:number):number {return (state>>i)&1}
function links(state:number):boolean[]{
  return pairs.map(([a,b])=>segment(state,a)===segment(state,b))
}
function solved(state:number,targetPair:number):boolean{
  return links(state).every((joined,i)=>joined===(i===targetPair))
}
// Breadth-first search in the space of port assignments.
function shortest(state:number,targetPair:number):number[]{
  const q:{state:number,moves:number[]}[]=[{state,moves:[]}]
  const seen=new Set([state])
  for(const item of q){
    if(solved(item.state,targetPair))return item.moves
    for(let i=0;i<3;i++){
      const next=item.state^(1<<i)
      if(!seen.has(next)){
        seen.add(next)
        q.push({state:next,moves:[...item.moves,i]})
      }
    }
  }
  throw Error('no solution')
}
export {pairs,segment,links,solved,shortest}

