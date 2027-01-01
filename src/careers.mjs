import { endings, pilotJournal, lastTestimony } from './pilot.mjs'
import { add } from './scavenger-inventory.mjs'
const roles = {
  medic: [
    'Aïcha',
    'Soigner une blessure, passer à Saint-Roch ou sauver un patient.',
    'Un antidote',
    'Un soin en plus',
  ],
  mechanic: [
    'Yanis',
    'Parcourir au moins 100 m au volant.',
    'Deux pièces',
    'Deux interventions gratuites de chaque type',
  ],
  quartermaster: [
    'Lina',
    'Rapporter 120 crédits de butin ou visiter le marché.',
    'Une ration',
    'Un chargeur supplémentaire',
  ],
}
export const sectors = {
  hospital: 'Saint-Roch',
  police: 'Commissariat',
  market: 'Marché',
  metro: 'Métro du Fort',
}
const medals = [
  ['manualDrops', 'Sous voile', 'Revenir après une ouverture manuelle.'],
  ['admissions', 'Ange gardien', 'Ramener un blessé à Saint-Roch.'],
  ['northBank', 'Rive droite', 'Rétablir la liaison à Paris et quitter la rive droite.'],
  ['teamAlps', 'Chef de cordée', 'Ramener Noor avec son escouade.'],
  ['duels', 'Porte-drapeau', 'Gagner un affrontement à deux camps.'],
  ['network', 'Réseau mondial', 'Rétablir les quatre liaisons terrestres.', 4],
  ['alpineFile', 'Le vol fantôme', 'Recouper les trois dossiers de Noor.', 3],
  ['veterans', 'Relève', 'Former les trois spécialistes.', 3],
  ['restored', 'Reconstruction', 'Ravitailler les quatre secteurs.', 4],
]
const file = [
  [
    'Noor · Le manifeste',
    'En quittant les Alpes, j’ai pris le double carbone du registre. Le numéro 07 figure sur deux lignes. Jules a les horaires à Paris.',
  ],
  [
    'Jules · Trois minutes',
    'La double fréquence confirme le second appareil. Le vol déclaré vide emportait le matériel de calibration de la clinique. Son émetteur porte le code de Monte-Carlo.',
  ],
  [
    'Lina · Le registre de Monaco',
    'Les archives C de Monaco contiennent les numéros de série des deux radios. Le premier pilote ne s’est jamais posé à Massilia. L’autre a guidé le convoi vers Saint-Roch. La prochaine piste est dans le métro du Fort.',
  ],
]
const instructions = [
  'Quittez l’Aiguille Blanche avec Noor en solo ou en équipe.',
  'Enregistrez les deux fréquences O et E à Paris puis évacuez.',
  'Sur Terre 1:1, rapportez les archives C depuis Monaco et évacuez.',
]
function integer(x, max) {
  return Number.isSafeInteger(x) ? Math.max(0, Math.min(x, max)) : 0
}
export function readProgress(b, raw) {
  b.pilotLog = []
  b.pilotReady = false
  if (Array.isArray(raw?.pilotLog)) {
    for (const id of raw.pilotLog)
      if (typeof id === 'string' && Object.hasOwn(endings, id) && !b.pilotLog.includes(id))
        b.pilotLog.push(id)
  }
  // The earlier log records the last testimony but had no consumption flag.
  const next = raw && Object.hasOwn(raw, 'nextPilot') ? raw.nextPilot : b.pilotLog.at(-1)
  b.nextPilot = next === b.pilotLog.at(-1) ? (next ?? null) : null
  b.training = {}
  b.routes = {}
  for (const id of Object.keys(roles))
    b.training[id] = b.hires.includes(id) ? integer(raw?.training?.[id], 6) : 0
  for (const id of Object.keys(sectors)) b.routes[id] = integer(raw?.routes?.[id], 2)
}
export function recount(p) {
  p.alpineFile = integer(p.alpineFile, 3)
  p.base.pilotReady = p.alpineFile === 3
  if (!p.base.pilotReady) {
    p.base.pilotLog = []
    p.base.nextPilot = null
  }
  p.veterans = Object.values(p.base.training).filter((v) => v >= 6).length
  p.restored = Object.values(p.base.routes).filter((v) => v >= 2).length
}
export function promote(p, g) {
  const b = p.base,
    updates = []
  if (!g.squad && g.pilotFlight?.delivered && g.pilotFlight.choice === b.nextPilot) b.nextPilot = null
  if (!['victory', 'extracted'].includes(g.outcome)) return updates
  const choice = g.pilot?.choice
  if (
    b.pilotReady &&
    g.outcome === 'extracted' &&
    !g.squad &&
    g.pilot?.played &&
    Object.hasOwn(endings, choice)
  ) {
    b.nextPilot = choice
    b.pilotLog = [...b.pilotLog.filter((id) => id !== choice), choice]
    updates.push('Vol 07 · ' + endings[choice].title + ' · Voir le refuge')
  }
  const assign = g.duty
  if (!['coop', 'zero', 'hardcore', 'infected'].includes(g.mode)) {
    const visited = new Set(g.visited ?? [])
    for (const id of visited) {
      if (!Object.hasOwn(sectors, id) || b.routes[id] >= 2) continue
      if (++b.routes[id] === 2) updates.push(sectors[id] + ' · Dépôt de secours ouvert')
    }
    const qualifies = {
      medic: g.player.trauma?.treated || visited.has('hospital') || g.sos?.phase === 'saved' || g.sos?.second?.phase === 'saved',
      mechanic: g.driven >= 100,
      quartermaster: g.player.loot >= 120 || visited.has('market'),
    }
    if (b.hires.includes(assign) && b.training[assign] < 6) {
      const last = b.training[assign]
      const score = (b.training[assign] = Math.min(6, last + 1 + Number(Boolean(qualifies[assign]))))
      const effect = last < 2 && score >= 2 ? roles[assign][2] : score === 6 ? roles[assign][3] : ''
      updates.push(roles[assign][0] + ' · ' + score + '/6' + (effect ? ' · ' + effect : ''))
    }
  }
  if (
    g.outcome === 'extracted' &&
    [
      g.mode === 'alps' || g.operation === 'alps',
      g.paris?.double,
      g.earth?.id === 'monaco' && g.earth.recovered.includes('C'),
    ][p.alpineFile]
  )
    updates.push(file[p.alpineFile++][0])
  recount(p)
  return updates
}
export function perks(g, b) {
  if (g.mode === 'factions' && !g.squad && !g.net && b.pilotReady) {
    const choice = lastTestimony(b)
    if (choice) g.pilotSupport ??= { choice, presence: 0, delivered: false }
  }
  if (b.pilotReady && !g.squad && ['classic', 'signal', 'horde', 'endless', 'rescue'].includes(g.mode)) {
    g.pilot = { played: false, choice: null }
    if (b.nextPilot && b.nextPilot === b.pilotLog?.at(-1))
      g.pilotFlight = { choice: b.nextPilot, stage: 0, delivered: false }
  }
  const level = b.training?.[g.duty] ?? 0
  if (level < 2) return
  if (g.duty === 'medic') {
    g.player.trauma.doses++
    if (level === 6) g.player.medkits++
  } else if (g.duty === 'mechanic') {
    add(g.raid.bag, 'parts', 2)
    if (level === 6) g.tank = g.repair = 2
  } else if (g.duty === 'quartermaster') {
    add(g.raid.bag, 'food', 1)
    if (level === 6) g.player.reserve += g.player.ammo
  }
}
export function journal(p, button) {
  const b = p.base
  const medalsWon = medals.filter(([id, , , n = 1]) => p[id] >= n)
  return `<article class="recording"><small>L’AIGUILLE BLANCHE  /  ${p.alpineFile} SUR 3</small>
    <h3>Le vol fantôme</h3><p>${instructions[p.alpineFile] ?? 'Enquête classée au refuge · Une piste reste à suivre sur la M2.'}</p>
    ${file
      .slice(0, p.alpineFile)
      .map(([name, text]) => `<h4>${name}</h4><p>${text}</p>`)
      .join('')}</article>
    ${pilotJournal(b)}
    <h3>Carrières</h3><p>Un retour en vie rapporte un point au spécialiste de garde. Réussissez sa mission pour un second point. Les avantages s’additionnent aux rangs 2 et 6.</p>
    ${Object.entries(roles)
      .map(
        ([id, [name, task, l2, l6]]) =>
          `<article class="recording"><small>${b.duty === id ? 'EN SERVICE' : b.hires.includes(id) ? 'AU REFUGE' : 'À RECRUTER'}</small><h3>${name} · ${b.training[id]}/6</h3><p>${task}</p><p>02 · ${l2}<br>06 · ${l6}</p></article>`,
      )
      .join('')}
    ${button('construction', 'Affecter un spécialiste')}
    <h3>Ravitaillement</h3><p>Deux retours de chaque quartier y débloquent une caisse permanente pour les sorties solo standard.</p>
    ${Object.entries(sectors)
      .map(
        ([id, name]) =>
          `<div class="row"><b>${name}</b><small>${b.routes[id] === 2 ? 'DÉPÔT OUVERT' : b.routes[id] + ' / 2'}</small></div>`,
      )
      .join('')}
    <h3>Insignes · ${medalsWon.length} / ${medals.length}</h3>
    ${medals.map(([id, name, text, n = 1]) => `<div class="row"><div><b>${name}</b><p>${text}</p></div><small>${p[id] >= n ? '✓ ACQUIS' : Math.min(n, p[id]) + ' / ' + n}</small></div>`).join('')}
    ${button('base', 'Retour au refuge')}`
}
