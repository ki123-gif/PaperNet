import type { Quad } from './vision'

// Pinhole estimate for an ordinary webcam. A single marker cannot tell us the
// real focal length. This scale affects apparent height, never the VLAN.
export const focal = (width: number, height: number) => Math.max(width, height) * 1.05
export const footprint = 128
type V = [number, number, number]
const length = ([x,y,z]: V) => Math.hypot(x,y,z)

// Build a projective basis from normalized, pattern-ordered corners. Local X
// runs across the paper, Z goes down the paper, Y points towards the viewer.
// The two measured axes retain the exact image homography of the paper plane.
export function markerMatrix(corners: Quad, width: number, height: number): number[] | null {
  if (!(width > 0 && height > 0)) return null
  const [a,b,c,d] = corners.map(p => ({x:(p.x-.5)*width, y:(.5-p.y)*height}))
  const ex=b.x-c.x, ey=b.y-c.y, fx=d.x-c.x, fy=d.y-c.y
  const gx=a.x-b.x+c.x-d.x, gy=a.y-b.y+c.y-d.y
  const det=ex*fy-ey*fx
  if (!(det > 1e-6)) return null
  const u=(gx*fy-gy*fx)/det, v=(ex*gy-ey*gx)/det
  if (Math.min(1+u,1+v,1+u+v)<.2) return null
  const f=focal(width,height)
  const x: V = [b.x*(1+u)-a.x, b.y*(1+u)-a.y, -f*u]
  const z: V = [d.x*(1+v)-a.x, d.y*(1+v)-a.y, -f*v]
  const up: V = [z[1]*x[2]-z[2]*x[1], z[2]*x[0]-z[0]*x[2], z[0]*x[1]-z[1]*x[0]]
  const scale=(length(x)+length(z))*.5
  if (!(length(up) > .25*scale*scale && up[2] > 0)) return null
  const origin: V = [a.x,a.y,-f]
  const matrix: number[] = []
  for (let k=0;k<3;k++) {
    const mid=origin[k]+(x[k]+z[k])*.5
    matrix.push(x[k]/scale, up[k]/length(up), z[k]/scale, footprint*mid/scale)
  }
  matrix.push(0,0,0,1)
  return matrix.every(Number.isFinite) ? matrix : null
}
