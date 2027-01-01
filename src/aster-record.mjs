// Le numéro de lit suit le bracelet, jamais l'ordre des sièges ni des porteurs.
// Le sac est scellé. Seuls les libellés de ce catalogue sont affichés au refuge.
const cards = [
  ['Lina', 'Entorse du genou gauche', 'Appareil photo, carte mémoire'],
  ['Marc', 'Fracture ouverte du tibia droit', 'Clés du garage, portefeuille'],
  ['Inès', 'Plaie de l’avant-bras gauche', 'Carnet de garde, stylo'],
  ['Samir', 'Luxation de l’épaule droite', 'Boussole, montre'],
]
export function bracelet(id, litter) {
  if (!Number.isSafeInteger(id) || id < 1 || !Number.isInteger(litter) || !cards[litter - 1]) return
  const [name, injury, bag] = cards[litter - 1]
  return { id, litter, name, injury, bag }
}

export function records(list) {
  const clean = []
  if (Array.isArray(list))
    for (const r of list.slice(0, 2)) {
      const b = bracelet(r?.id, r?.litter)
      if (b && !clean.some((c) => c.id === b.id || c.litter === b.litter)) clean.push(b)
    }
  return clean
}
export const casesOf = (g) => (!g?.sos ? [] : g.sos.second ? [g.sos, g.sos.second] : [g.sos])
export const activeCases = (g) => casesOf(g).filter((s) => s.phase !== 'saved')
export const caseFor = (g, a) => casesOf(g).find((s) => s.ally === a)
export const byBracelet = (g, id) => casesOf(g).find((s) => s.transfer && s.ally.id === id)
export const caseSlot = (g, a) => (a === g.sos?.ally ? -1 : a === g.sos?.second?.ally ? -2 : (a.slot ?? 0))

const summary = (r) =>
  '<p>Lit ' +
  r.litter +
  ' · ' +
  r.name +
  ' · Bracelet ' +
  r.id +
  '<br>' +
  r.injury +
  '<br>Sac scellé · ' +
  r.bag +
  '</p>'
export const wardBoard = (p) => records(p.ward).map(summary).join('')
export const asterReport = (g) =>
  casesOf(g)
    .filter((s) => s.transfer)
    .map((s) => {
      const r = bracelet(s.ally.id, s.transfer.litter)
      if (!r) return ''
      return (
        '<article class="recording"><small>SAINT-ROCH / ASTER 07</small>' +
        summary(r) +
        '<p>' +
        (s.phase === 'saved'
          ? 'Admission confirmée. Un soin vous attend au refuge.'
          : 'Transfert interrompu. Le patient reste sans nouvelles.') +
        '</p></article>'
      )
    })
    .join('')

// Older checkpoints only stored the name and bed. Accept those, but never
// accept one bracelet in two places, or an ambulance without its passenger.
export function validWard(g) {
  const cases = casesOf(g)
  const ids = new Set(),
    beds = new Set()
  for (const [i, s] of cases.entries()) {
    if (!s?.team || !s.transfer || !s.ally || s.ally.slot !== -1 - i || (i && s.second)) return false
    const a = s.ally,
      r = s.transfer
    const expected = bracelet(a.id, r.litter)
    if (!expected || ids.has(a.id) || beds.has(r.litter) || r.name !== expected.name) return false
    if (r.id != null && (r.id !== a.id || r.injury !== expected.injury || r.bag !== expected.bag))
      return false
    ids.add(a.id)
    beds.add(r.litter)
    if (
      a.car != null &&
      (a.aboard ||
        a.carryPose ||
        s.phase !== 'escort' ||
        g.vehicles.find((v) => v.id === a.car)?.clinic?.evacuee !== r.litter)
    )
      return false
  }
  return !g.vehicles.some(
    (v) =>
      v.clinic?.evacuee && !cases.some((s) => s.ally.car === v.id && s.transfer.litter === v.clinic.evacuee),
  )
}
