import { rise, sites } from './heights-layout.mjs'
const estate = sites[0]
const x = estate.x + 1.178,
  z = estate.z
export const anchors = [
  { x, z: z + 4.57 },
  { x, z: z - 4.57 },
]
export const opening = { x: estate.x + 11.85, z: z + 4.49 }
export const debris = [
  { x, z, w: 2.19, d: 6.98, h: 1.04, y: 0, floor: 0, site: estate, kind: 'ruin' },
  { x, z, w: 2.19, d: 6.98, h: 0.97, y: rise, floor: 1, site: estate, kind: 'ruin' },
]
export function part(o) {
  if (o.kind === 'ruin') return 'ruin'
  if (o.site?.id !== 'estate' || o.floor !== 0) return
  if (o.kind === 'step') return 'stairs'
  if (
    Math.abs(o.x - opening.x) < 0.01 &&
    ['outer', 'sill'].includes(o.kind) &&
    Math.abs(o.z - opening.z) < 1.9
  )
    return 'wall'
}
