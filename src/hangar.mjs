// Les positions des cloisons et du mobilier servent aussi au rendu de l'annexe.
export const bulkheads = [
  [35, -7.5, 0.22, 5],
  [35, 0.5, 0.22, 5],
  [35, 8, 0.22, 4],
  [31.5, 1, 7, 0.22],
  [45, -8, 0.22, 4],
  [45, 0.5, 0.22, 6],
  [45, 9, 0.22, 2],
  [48.5, 1, 7, 0.22],
]
export const furniture = [
  [30, -7.5, 1.15, 2.3],
  [33, -7.5, 1.15, 2.3],
  [30, -3.1, 1.15, 2.3],
  [32, 8, 4, 1.2],
  [40, -6, 5, 2.5],
  [48, -6.1, 2.5, 5.7],
  [48, 8.5, 5, 0.9],
  [51, -3.2, 1.1, 3],
  [28.65, 4, 1, 3],
  [44, -9.3, 1.5, 0.8],
]
const obstacles = [...bulkheads, ...furniture]
export const inAnnex = (p) => p.x > 20
export function walkAnnex(p, dx, dz) {
  const wall = (x, z) =>
    x < 28.38 ||
    x > 51.62 ||
    z < -9.62 ||
    z > 9.62 ||
    obstacles.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + 0.33 && Math.abs(z - cz) < d / 2 + 0.33)
  if (!wall(p.x + dx, p.z)) p.x += dx
  if (!wall(p.x, p.z + dz)) p.z += dz
}
export const tasks = {
  medic: ['Aïcha · Soin de terrain', 'Trousse +1'],
  mechanic: ['Yanis · Trousse de dépannage', 'Pièces +3'],
  quartermaster: ['Lina · Chargeur de secours', 'Un chargeur en réserve'],
  bed: ['Dortoir · Prendre une ration', 'Ration et eau'],
  gear: ['Marché · Prendre une protection', 'Protection +20'],
  brief: ['Commandement · Kit de diversion', 'Pièces +2 et eau'],
  antidote: ['Infirmerie · Dose NEX-13', 'Antidote +1'],
}
const stations = [
  [7.1, 5.55, 'annex', 'Descendre au hangar'],
  [7.45, 0.65, 'ready', 'Se déclarer prêt au départ'],
  [-5.8, -4.5, 'arm', 'Armurerie · Changer d’arme'],
  [5.8, -4.5, 'antidote'],
  [-7.35, 5.55, 'mechanic'],
  [-7.3, 0.65, 'brief'],
  [0, 7.6, 'annex', 'Descendre au hangar'],
  [40, 9.6, 'return', 'Remonter au stand de tir'],
  [30, -6.4, 'bed'],
  [33, -6.4, 'bed'],
  [30, -3.1, 'bed'],
  [48, -3, 'mechanic'],
  [32, 7.3, 'gear'],
  [40, -4.8, 'brief'],
  [48, 8, 'trophy', 'Consulter le palmarès du poste'],
  [34, -3.2, 'medic'],
  [49.8, -2, 'mechanic'],
  [30.2, 6.5, 'quartermaster'],
]
export function visitors() {
  return [
    [34, -3.2, 1.4],
    [49.8, -2, 0.5],
    [30.2, 6.5, 3.7],
  ].map(([x, z, yaw], i) => ({
    id: 620 + i,
    kind: 'player',
    hp: 100,
    x,
    z,
    y: 0,
    yaw,
    speed: 0,
  }))
}
export function hubStation(g, input) {
  const p = g.player
  let best = 2.36,
    selected
  for (const [x, z, job, title] of stations) {
    const d = Math.hypot(p.x - x, p.z - z)
    if (d >= best) continue
    best = d
    selected = { job, title: title ?? tasks[job][0] }
  }
  if (!selected) return
  const { job, title } = selected
  const message = (text) => {
    p.notice = text
    p.noticeUntil = g.time + 3
  }
  g.prompt = { action: 'use', text: job === 'ready' && p.ready ? 'Annuler le départ' : title }
  if (!input.use) return
  if (job === 'annex' || job === 'return') {
    const down = job === 'annex'
    Object.assign(p, {
      x: (down ? 40 : 0) + (p.slot - 1.5) * 0.8,
      z: down ? 7.55 : 5.65,
      y: 0,
      vy: 0,
      speed: 0,
    })
    message(down ? 'Dortoir à gauche · Garage à droite · Commandement au fond' : 'Embarquement à droite')
  } else if (job === 'ready') p.ready = !p.ready
  else if (job === 'arm') {
    const names = ['rifle', 'smg', 'shotgun']
    p.choice = names[(names.indexOf(p.choice) + 1) % 3]
    message('Arme au départ · ' + ['FA-47', 'Vesper 9', 'Bastion 12'][names.indexOf(p.choice)])
  } else if (job === 'trophy') {
    const b = g.post.base
    message(b.runs + ' sorties · ' + b.watches + ' défenses · ' + b.stock + ' matériaux')
  } else {
    p.kit = job
    message('Lot choisi · ' + tasks[job][1])
  }
}
