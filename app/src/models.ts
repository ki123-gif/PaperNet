import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
// One off-screen context. Render once per type and re-use small sprites so moving
// markers never requires a second WebGL context or a continuous 3D render loop.
export function models() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 60)
  camera.position.set(0, 5.3, 11)
  camera.lookAt(0, 0, 0.25)
  const ambient = new T.HemisphereLight(0xfffbf4, 0xc6c0b1, 1.85)
  const key = new T.DirectionalLight(0xfffcf6, 2.25)
  key.position.set(-4, 7, 5)
  const fill = new T.DirectionalLight(0xbedbef, 0.85)
  fill.position.set(4, 3, -3)
  scene.add(ambient, key, fill)
  const geometry = new Map<string, T.BufferGeometry>(),
    materials = new Map<string, T.Material>()
  function box(
    root: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    r = 0.025,
  ) {
    const k = [w, h, d, r].join('/')
    if (!geometry.has(k))
      geometry.set(k, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d))
    if (!materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.7 }))
    const mesh = new T.Mesh(geometry.get(k), materials.get(color))
    mesh.position.set(x, y, z)
    root.add(mesh)
    return mesh
  }
  function texture(label: string, color: string) {
    const c = document.createElement('canvas')
    c.width = 384
    c.height = 288
    const ctx = c.getContext('2d')!,
      g = ctx.createRadialGradient(160, 110, 10, 190, 144, 235)
    g.addColorStop(0, color)
    g.addColorStop(1, { blue: '#142da0', teal: '#005943', amber: '#9e4a13' }[color] || '#132537')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 384, 288)
    ctx.fillStyle = '#ffffff0e'
    for (let y = 0; y < 288; y += 5) ctx.fillRect(0, y, 384, 2)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 196px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(label, 192, 213)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    return tex
  }
  const pc = (i: number, v: number) => {
    const root = new T.Group()
    const cream = '#e6dfce',
      shade = '#afa997'
    box(root, 0, -1.055, -0.03, 2.12, 0.26, 1.28, shade, 0.08)
    box(root, 0, -0.85, -0.06, 1.34, 0.42, 1.16, '#beb5a4', 0.065)
    box(root, 0, 0.25, -0.14, 2.43, 2.1, 1.47, cream, 0.15)
    box(root, 0, 0.25, 0.51, 2.48, 2.12, 0.43, '#f5efde', 0.105)
    box(root, 0, 0.37, 0.728, 2.11, 1.62, 0.067, shade, 0.085)
    box(root, 0, 0.37, 0.75, 2, 1.53, 0.075, '#293238', 0.072)
    const tex = texture('ABCDE'[i], ['#3f78ff', '#16c794', '#f49b3b'][v])
    const screen = new T.MeshBasicMaterial({ map: tex })
    const face = box(root, 0, 0.37, 0.792, 1.91, 1.43, 0.045, cream, 0.045)
    face.material = screen
    box(root, 0.8, -0.59, 0.757, 0.13, 0.06, 0.05, '#33b580')
    for (let k = 0; k < 5; k++)
      box(root, -0.95 + k * 0.105, -0.58, 0.742, 0.053, 0.11, 0.045, '#766f61', 0.005)
    for (const x of [-1.217, 1.217])
      for (let k = 0; k < 7; k++)
        box(root, x, 0.62 - k * 0.103, -0.18, 0.017, 0.048, 0.77, '#79786f', 0.006)
    const keys = new T.Group()
    root.add(keys)
    keys.position.set(0, -1, 1.26)
    keys.rotation.x = 0.16
    box(keys, 0, 0, 0, 2.12, 0.13, 0.81, cream, 0.055)
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 12; k++) {
        if (j === 3 && k > 2 && k < 9) continue
        box(
          keys,
          -0.9 + k * 0.164 + (j === 3 && k === 2 ? 0.49 : 0),
          0.085,
          -0.27 + j * 0.178,
          j === 3 && k === 2 ? 1.13 : 0.143,
          0.09,
          0.15,
          j === 3 ? '#c2bcaf' : '#d6d1c4',
          0.018,
        )
      }
    root.rotation.y = v === 0 ? 0.32 : v === 1 ? -0.32 : 0.05
    scene.add(root)
    renderer.render(scene, camera)
    const uri = canvas.toDataURL()
    scene.remove(root)
    screen.dispose()
    tex.dispose()
    return uri
  }
  const icons: string[][] = []
  try {
    renderer.setSize(300, 300, false)
    for (let i = 0; i < 5; i++) icons.push([pc(i, 0), pc(i, 1), ...(i < 2 ? [pc(i, 2)] : [])])
    return icons
  } finally {
    geometry.forEach((o) => o.dispose())
    materials.forEach((o) => o.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
