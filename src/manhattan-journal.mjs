import { backStreets } from './manhattan-layout.mjs'

// Les issues utilisées par une équipe restent marquées pour celle qui suit.
// Garder le journal au Poste Nord lie sa validation au règlement du même reçu.
export function validJournal(log) {
  return (
    log == null ||
    (Array.isArray(log) &&
      log.length <= 6 &&
      log.every(
        (r) =>
          Number.isSafeInteger(r?.run) &&
          r.run > 0 &&
          [1, 2, 3, 4].includes(r.crew) &&
          ['X', 'Y'].includes(r.exit) &&
          [1, 2].includes(r.A) &&
          [1, 2].includes(r.B),
      ))
  )
}
export function archiveRescue(g, exit, count) {
  if (!g.post || !['X', 'Y'].includes(exit)) return
  const base = g.post.base,
    trail = g.manhattan.trail
  const surface = exit === 'X'
  const r = {
    run: base.runs + 1,
    exit,
    crew: count,
    A: trail?.A || (surface ? 2 : 1),
    B: trail?.B || (surface ? 1 : 2),
  }
  base.nyc = [...(base.nyc ?? []).slice(-5), r]
}
export function dispatchEntries(g) {
  const m = g.manhattan
  m.trail = {}
  m.log = g.post?.base.nyc ?? []
  const r = m.log.at(-1)
  if (!r) return
  for (const [site, code] of [
    ['A', '3'],
    ['B', '4'],
  ]) {
    const post = g.earth.posts.find((v) => v.code === site)
    const door = r[site]
    const location = backStreets(post)[door]
    g.earth.posts.push({
      ...location,
      code,
      site,
      door,
      name: site + ' · Secours ' + (door === 1 ? 'ouest' : 'est'),
    })
  }
}
export function dispatchNote(r) {
  return (
    'N° ' +
    r.run +
    '   /   ' +
    r.crew +
    ' évacués par ' +
    r.exit +
    '   /   ' +
    (r.exit === 'X' ? 'Convoi de surface' : 'Ligne L') +
    '   /   A' +
    r.A +
    '   B' +
    r.B
  )
}
export function trailSide(m) {
  if (!m?.log?.length) return 0
  const r = m.log.at(-1)
  return (m.room === 'clinic' ? r.A : m.room === 'tower' ? r.B : 0) || 0
}
