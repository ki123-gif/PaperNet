import { expect, test } from 'vitest'
import { markerMatrix, focal, footprint } from '../src/pose'
import { cell, detect, type Quad } from '../src/vision'
import { track, blankTracking } from '../src/tracking'

test('camera projection fits each measured corner in portrait and landscape', () => {
  const corners:Quad=[{x:.2,y:.22},{x:.7,y:.26},{x:.75,y:.67},{x:.13,y:.72}]
  for(const [w,h] of [[1280,720],[720,1280],[386,268]]){
    const f=focal(w,h)
    for(let spin=0;spin<4;spin++){
      const quad=corners.map((_,i)=>corners[(spin+i)%4]) as Quad
      const m=markerMatrix(quad,w,h)!
      expect(m).toHaveLength(16)
      for(const [i,[s,t]] of [[-1,-1],[1,-1],[1,1],[-1,1]].entries()){
        const [X,Y,Z]=[0,4,8].map(k=>m[k+3]+(m[k]*s+m[k+2]*t)*footprint/2)
        expect(Z).toBeLessThan(0)
        expect(.5-f*X/(Z*w)).toBeCloseTo(quad[i].x,7)
        expect(.5+f*Y/(Z*h)).toBeCloseTo(quad[i].y,7)
      }
      expect(m[9]).toBeGreaterThan(0)
    }
  }
})

test('collapsed, mirrored and non-finite markers cannot draw a model',()=>{
  const a={x:.1,y:.1}, b={x:.4,y:.1}, c={x:.4,y:.4}, d={x:.1,y:.4}
  expect(markerMatrix([a,a,a,a],800,600)).toBeNull()
  expect(markerMatrix([a,d,c,b],800,600)).toBeNull()
  expect(markerMatrix([a,b,c,{x:NaN,y:0}],800,600)).toBeNull()
  expect(markerMatrix([a,b,c,d],0,0)).toBeNull()
})

test('all printed IDs keep the same physical corner after quarter turns',()=>{
  for(let id=0;id<3;id++)for(let rotation=0;rotation<4;rotation++){
    const w=136
    const data=new Uint8ClampedArray(w*w*4).fill(255)
    for(let i=0;i<36;i++){
      let x=i%6,y=Math.floor(i/6)
      if(cell(id,x,y))continue
      for(let k=0;k<rotation;k++)[x,y]=[5-y,x]
      for(let j=0;j<16;j++){
        const pos=4*((20+y*16+j)*w+20+x*16)
        data.fill(0,pos,pos+64)
      }
    }
    const hit=detect({data,width:w,height:w})[id]!
    const corners=hit.corners!
    for(let k=0;k<4;k++){
      const [x,y]=[[20,20],[115,20],[115,115],[20,115]][(k+rotation)%4]
      expect(corners[k]).toEqual({x:x/w,y:y/w})
    }
  }
})

test('loss removes the pose, and recovery never inherits a missing card’s old corners',()=>{
  const marker={x:.21,y:.3,angle:0,side:60,errors:0,corners:[{x:.1,y:.2},{x:.3,y:.2},{x:.3,y:.4},{x:.1,y:.4}] as Quad}
  let marks=blankTracking()
  for(let i=0;i<3;i++)marks=track(marks,[marker,null,null])
  const lost=track(marks,[null,null,null])
  expect(lost[0].hit).toBeNull()
  const next={...marker,x:.75,corners:marker.corners.map(p=>({...p,x:p.x+.54})) as Quad}
  const restored=track(lost,[next,null,null])
  expect(restored[0].hit!.corners).toEqual(next.corners)
  expect(restored[0].n).toBe(1)
  expect(restored[0].group).toBe(1)
})
