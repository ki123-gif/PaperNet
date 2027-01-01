import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { cell } from './vision'

// Orthographic projection. A unit along the desk projects to 0.6 pixels down
// and a unit of height projects to 0.8 pixels up in the stage coordinate system.
export const span = 226
export const blue = '#2259f1', jade = '#009675'
const ink = '#132437', shell = '#f3f5f6', trim = '#a5b2c4'
type Part = T.Mesh<T.BufferGeometry,T.Material>
export type Station = {
  root: T.Group
  topID?: T.Mesh
  setGroup(v: number): void
}

function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function display(i:number, v:number) {
  const color = v===2 ? ['#ffb235','#df7620','#a63811'] : v ? ['#04d3a6','#009675','#00614f'] : ['#4a9dff','#2055ed','#172aba']
  return paint(480, 324, c => {
    const bg=c.createLinearGradient(0,0,190,342)
    color.forEach((x,j)=>bg.addColorStop(j/2,x))
    c.fillStyle=bg
    c.fillRect(0,0,480,324)
    c.fillStyle='#ffffff17'
    c.beginPath()
    c.moveTo(0,0); c.lineTo(440,0); c.bezierCurveTo(240,22,280,156,0,215)
    c.fill()
    for(let y=1;y<324;y+=6) c.fillRect(0,y,480,1)
    c.font='bold 245px Arial'
    c.fillStyle='#fff'
    c.textAlign='center'
    c.fillText('ABCDE'[i],240,249)
    c.lineWidth=7
    c.strokeStyle='#00063344'
    c.strokeRect(0,0,480,324)
  })
}

function groundShadow() {
  return paint(512,512,c=>{
    for(const [offset,blur,alpha] of [[14,27,0.32],[6,8,0.19],[3,3,0.17]]) {
      c.save()
      c.fillStyle='rgba(14,37,76,'+alpha+')'
      c.filter='blur('+blur+'px)'
      c.beginPath()
      c.roundRect(64+offset,64+offset,384,384,30)
      c.fill()
      c.restore()
    }
  })
}

export function makeHardware(canvas: HTMLCanvasElement, baking=false, overhead=false) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:baking})
  if(!gl) return null
  const renderer = new T.WebGLRenderer({ canvas,context:gl, alpha:true, antialias:true })
  renderer.setClearColor(0,0)
  const scene=new T.Scene()
  const cam=new T.OrthographicCamera(-320,320,208,-208,1,2500)
  cam.position.set(0,720,960)
  cam.lookAt(0,0,0)
  const sun=new T.DirectionalLight(0xfffefa,2.32)
  sun.position.set(-380,620,270)
  const edge=new T.DirectionalLight(0xc6e0ff,1.6)
  edge.position.set(220,460,-490)
  const fill=new T.DirectionalLight(0xe4edff,.57)
  fill.position.set(0,70,450)
  scene.add(new T.HemisphereLight(0xf7faff,0x9baeca,1.18),sun,edge,fill)

  const shapes=new Map<string,T.BufferGeometry>()
  const paints=new Map<string,T.MeshStandardMaterial>()
  const materials=new Set<T.Material>(), maps=new Set<T.Texture>()
  const made=new Set<T.BufferGeometry>()
  const shadow=groundShadow()
  function surface(color:string) {
    let m=paints.get(color)
    if(!m) {
      m=new T.MeshStandardMaterial({color,roughness:.57,metalness:.06})
      paints.set(color,m)
      materials.add(m)
    }
    return m
  }
  function inkMat(map:T.Texture) {
    const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
    materials.add(mat)
    maps.add(map)
    return mat
  }
  function box(root:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,col:string,r=0) {
    const k=[w,h,d,r].join()
    let shape=shapes.get(k)
    if(!shape){
      shape=r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d)
      shapes.set(k,shape)
    }
    const mesh=new T.Mesh(shape,surface(col))
    mesh.position.set(x,y,z)
    root.add(mesh)
    return mesh
  }
  function decal(root:T.Group,mat:T.Material,x:number,y:number,z:number,w:number,h:number,flat=false){
    const geo=new T.PlaneGeometry(w,h)
    made.add(geo)
    const face=new T.Mesh(geo,mat)
    face.position.set(x,y,z)
    if(flat) face.rotation.x=-Math.PI/2
    root.add(face)
    return face
  }
  // Static parts sharing a material (keycaps, grille slots, ports) draw in one call.
  function batch(root:T.Group){
    const groups=new Map<T.Material,Part[]>()
    for (const mesh of root.children) {
      if(!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshStandardMaterial))continue
      if(!groups.has(mesh.material)) groups.set(mesh.material,[])
      groups.get(mesh.material)!.push(mesh)
    }
    for(const [mat,parts] of groups){
      if(parts.length<2)continue
      const pieces=parts.map(m=>{
        m.updateMatrix()
        const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
        root.remove(m)
        return g.applyMatrix4(m.matrix)
      })
      const geo=mergeGeometries(pieces)
      pieces.forEach(g=>g.dispose())
      made.add(geo)
      root.add(new T.Mesh(geo,mat))
    }
  }

  function pc(i:number): Station {
    const root=new T.Group()
    // Laminated marker tile with coloured edge, and contact shadows under each component.
    decal(root,inkMat(shadow),0,.01,0,198,177,true)
    box(root,0,3.2,0,148,6.1,132,'#b6c4d7',3)
    box(root,0,6,0,148,4.5,132,'#f9fbff',2.2)
    const band=box(root,0,3.3,0,148.2,1.8,132.2,blue,.9)
    const stamp=paint(192,192,c=>{
      c.fillStyle='#162847'
      c.fillRect(0,0,192,192)
      c.fillStyle='#fff'
      if(i<3) {
        for(let y=1;y<=4;y++)for(let x=1;x<=4;x++)if(cell(i,x,y)) c.fillRect(32*x,32*y,32,32)
      } else {
        c.font='bold 128px Arial'
        c.textAlign='center'
        c.fillText('ABCDE'[i],96,142)
      }
    })
    decal(root,inkMat(stamp),-58,8.33,47,21,21,true)
    decal(root,inkMat(shadow),0,8.36,-20,125,88,true)
    box(root,0,11.5,-21,80,6.5,53,trim,3)
    box(root,0,14.5,-21,82,5,56,'#ebf1f6',2.5)
    box(root,0,20,-21,59,12,44,'#8494a8',3)
    // Curved ivory cabinet and recessed screen.
    box(root,0,62,-23,105,83,60,'#dce3ea',8)
    box(root,0,62,-1,107,85,21,shell,7.5)
    box(root,0,65,9.3,94,66,4.1,'#8996a5',2)
    box(root,0,65,10.4,92,64,4.4,'#142340',2)
    const screens=[inkMat(display(i,0)),inkMat(display(i,1))]
    if(baking) screens.push(inkMat(display(i,2)))
    const face=decal(root,screens[0],0,65,12.66,86,58)
    // A small, matching equipment ID remains readable directly above the card.
    const topID=overhead ? decal(root,screens[0],0,104.7,-14,34,23,true) : undefined
    for(const side of [-1,1]) {
      for(let n=0;n<8;n++)box(root,52.55*side,79-4*n,-29,.5,2,25,'#8191a7',.2)
    }
    for(let n=0;n<10;n++)box(root,-29+n*6.45,103.47,-30,3.1,.34,17,'#8997ab',.15)
    for(let n=0;n<6;n++)box(root,-40+n*4,26,9.7,1.6,4.4,.8,'#79899c',.3)
    box(root,22,26,9.6,20,2,1,trim,.4)
    box(root,39,26,9.7,6,3,1,jade,.45)
    // Keyboard, space bar, single coloured Enter key and mouse.
    decal(root,inkMat(shadow),0,8.5,39,117,43,true)
    box(root,0,11.2,37,87,5,30,'#abb9ca',2.3)
    box(root,0,13,37,87,4.4,30,'#f2f5fa',2)
    box(root,0,15,37,82,1,26,'#7d8c9f')
    for(let j=0;j<4;j++)for(let k=0;k<12;k++) {
      if(j===3 && k>2 && k<9) continue
      const wide=j===3&&k===2
      box(root,-36.6+k*6.66+(wide?20:0),16.5,27.6+j*6.25,wide?39.5:5.9,3.25,5.65,
        k===11&&j===2?blue:j===3||k===11?'#c7d1de':shell,1)
    }
    decal(root,inkMat(shadow),56,8.4,38,21,35,true)
    box(root,56,12,37,13.5,7.4,21,'#dee5f0',3.6)
    box(root,56,15.8,32.5,1.4,1.2,5,trim,.5)
    // Keep the colour strip independent of the static batch.
    root.remove(band)
    batch(root)
    root.add(band)
    scene.add(root)
    return {root,topID,setGroup(v:number) {
      if(topID) topID.material=screens[v]
      face.material=screens[v]
      band.material=surface(v===2?'#df7620':v?jade:blue)
    }}
  }

  function hub(){
    const root=new T.Group()
    decal(root,inkMat(shadow),0,.03,0,218,114,true)
    for (const x of [-61,61])box(root,x,3,0,17,6,53,'#1f2c45',2)
    box(root,0,17,0,160,26,79,'#253753',4)
    box(root,0,26,0,161,11,80,'#425572',3)
    box(root,0,16,38.4,156,22,5,'#16233b',2)
    const label=paint(576,208,c=>{
      c.fillStyle='#f3f7ff'
      c.beginPath()
      c.moveTo(25,137);c.lineTo(38,65);c.lineTo(74,90);c.lineTo(112,61);c.lineTo(118,139)
      c.lineTo(74,121);c.fill()
      c.font='bold 77px Arial'; c.fillText('PaperNet',143,127)
    })
    decal(root,inkMat(label),0,31.55,4,96,35,true)
    for (const s of [-1,1]) for(let j=0;j<11;j++)
      box(root,64*s,31.5,-22+j*4.4,16,.26,1.85,'#1c2f4d')
    for (let j=0;j<8;j++){
      const x=-63+18*j
      box(root,x,15,41,15.7,12,2,'#91a3b7',.9)
      box(root,x,15.4,42,13.6,9.4,2.4,'#07101f',.7)
      box(root,x,10.9,43,6.4,2.2,.9,'#080e19')
      for(let k=0;k<6;k++)box(root,x-4+k*1.6,18.8,43.2,.9,1,.6,'#ddba6a')
      box(root,x,25,41,4.4,2.1,.6,[0,3,7].includes(j)?'#54ffbc':'#647792')
    }
    batch(root)
    scene.add(root)
    return root
  }
  const stations=(baking?[0,1,2,3,4]:[0,1,2]).map(pc)
  const router=hub()
  function size(w:number,h:number,pixelRatio:number){
    cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2
    cam.updateProjectionMatrix()
    renderer.setSize(Math.round(w*pixelRatio),Math.round(h*pixelRatio),false)
  }
  return {
    stations,router,size,
    render:(view:T.Camera=cam)=>renderer.render(scene,view),
    dispose(){
      shapes.forEach(g=>g.dispose())
      made.forEach(g=>g.dispose())
      materials.forEach(m=>m.dispose())
      maps.forEach(t=>t.dispose())
      renderer.dispose()
    }
  }
}
