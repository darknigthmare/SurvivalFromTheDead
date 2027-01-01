import { obstacles } from './world-layout.mjs'

// Les points de sortie sont sur les deux faces sans auvent de chaque îlot.
// Les noms servent au registre du parachutiste et à l'annonce d'arrivée.
export const terraces = [
  [-19, -46, 'Vigie nord'],
  [-20, -17, 'Cours du Fort'],
  [-20, 7, 'Les Arcades'],
  [-20, 38, 'Les Orangers'],
  [-49, 0, 'Belle-Rive'],
  [-45, 43, 'Mistral'],
  [24, -45, 'Fret 01'],
  [50, -20, 'Fret 03'],
].map(([x, z, name], i) => {
  const box = obstacles.find((b) => b.x === x && b.z === z && ['building', 'hangar'].includes(b.kind))
  const side = box.kind === 'hangar' ? 1 : -1
  const lines = [
    { x, z: z - box.d / 2, dx: 0, dz: -1 },
    { x: x + (side * box.w) / 2, z, dx: side, dz: 0 },
  ]
  return { box, name, lines, id: i + 1 }
})

export function terraceAt(p, margin = 0) {
  return terraces.find(
    ({ box: b }) => Math.abs(p.x - b.x) <= b.w / 2 - margin && Math.abs(p.z - b.z) <= b.d / 2 - margin,
  )
}
export const ropeEnd = ({ x, z, dx, dz }) => ({ x: x + dx * 0.89, z: z + dz * 0.89 })

export function portLanding(g) {
  return (
    !!g.halo &&
    !g.assault &&
    !g.paris &&
    !g.alps &&
    !g.earth &&
    !g.vault &&
    !['tokyo', 'paris', 'earth', 'alps'].includes(g.operation ?? g.mode)
  )
}

// Circulation d'air à l'approche des façades. Un bâtiment intercepte le
// courant d'ouest et le dévie vers le bord le plus proche sous le vent.
const walls = obstacles.filter((b) => b.kind === 'building' || b.kind === 'hangar')
export function glideWind(g, p, d) {
  const a = d.altitude
  const t = d.elapsed + ((g.seed ?? 0) % 59)
  const gust = 0.3 * Math.sin(t * 0.92) + 0.23 * Math.sin(0.06 * p.z - t * 1.53)
  const strength = 1 + (g.weather?.rain ?? 0) * 0.48
  let x = 1.6 + gust,
    z = 0.55 + 0.37 * Math.sin(t * 0.68)
  if (a < 26 && portLanding(g)) {
    for (const b of walls) {
      const along = p.z - b.z
      const gap = b.x - b.w / 2 - p.x
      if (Math.abs(along) > b.d / 2 + 3 || gap < -3 || gap > 9) continue
      const zone = (1 - Math.abs(gap - 3) / 6) * Math.max(0, Math.min(1, (b.h + 9 - a) / 9))
      x *= 1 - 0.86 * zone
      z += Math.sign(along) * 2.44 * zone
    }
  }
  const drift = Math.min(1, Math.max(0, a - (d.ground || 0)) / 9) * strength
  return { x: x * drift, z: z * drift }
}
