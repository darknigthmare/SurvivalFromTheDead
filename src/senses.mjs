// Ce que la fumée et l'éclat retirent aux sens des infectés et des rivaux.
// Aucune dépendance : ces fonctions sont lues par la vue, l'ouïe et le rendu.
export const smoke = Object.freeze({ radius: 4.3, rise: 1.9, life: 15, fade: 3.5, thick: 1.5 })
export function cloudRadius(c, time) {
  const age = time - c.start,
    left = c.until - time
  if (age <= 0 || left <= 0) return 0
  const grow = 1 - (1 - Math.min(1, age / smoke.rise)) ** 3
  return smoke.radius * grow * Math.min(1, 0.25 + (0.75 * left) / smoke.fade)
}
// Part du regard arrêtée entre deux points, de 0 à 1. On mesure l'épaisseur
// réellement traversée : longer un nuage ne cache personne.
export function veil(g, a, b) {
  const clouds = g.clouds
  if (!clouds?.length) return 0
  const ax = a.x,
    az = a.z,
    ay = (a.y || 0) + 1.35
  const dx = b.x - ax,
    dz = b.z - az,
    dy = (b.y || 0) + 1.2 - ay
  const squared = dx * dx + dy * dy + dz * dz
  // À bout de bras, on distingue toujours une silhouette.
  if (squared < 2.4 * 2.4) return 0
  const length = Math.sqrt(squared)
  let thick = 0
  for (const c of clouds) {
    const r = cloudRadius(c, g.time)
    if (!r) continue
    const ox = ax - c.x,
      oz = az - c.z,
      oy = ay - (c.y + 0.9)
    const along = (ox * dx + oy * dy + oz * dz) / length
    const inside = ox * ox + oy * oy + oz * oz - r * r
    const disc = along * along - inside
    if (disc <= 0) continue
    const half = Math.sqrt(disc)
    const chord = Math.min(length, half - along) - Math.max(0, -half - along)
    if (chord > 0) thick += chord
  }
  return Math.min(1, thick / smoke.thick)
}
export const hidden = (g, a, b) => veil(g, a, b) > 0.6

// Un corps ébloui ne choisit plus de cible et ne frappe plus. Il reste
// solide, exposé et sensible aux poussées.
export function stunned(a, dt) {
  if (!(a.dazed > 0)) return false
  a.dazed -= dt
  if (a.dazed <= 0) {
    delete a.dazed
    a.think = 0
    return false
  }
  a.target = a.waypoint = a.obstruction = null
  a.strikeTarget = null
  a.windup = a.dash = 0
  delete a.inquiry
  a.stagger = Math.min(1, 0.35 + a.dazed * 0.4)
  return true
}
