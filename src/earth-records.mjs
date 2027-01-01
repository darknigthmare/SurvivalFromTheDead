// Fictional radio dispatches, in the same east/south metre space as the streets.
export const rosters = {
  nyc: ['June', 'Dev', 'Carmen'],
  monaco: ['Lou', 'Karim', 'Chiara'],
  berlin: ['Anja', 'Emil', 'Yusuf'],
  utrecht: ['Lotte', 'Sem', 'Sanne'],
}
export const codes = ['A', 'B', 'C']
export const dispatchKey = (sector, code) => sector + '/' + code
export const knownDispatches = (raw) =>
  Object.keys(rosters)
    .flatMap((id) => codes.map((c) => dispatchKey(id, c)))
    .filter((k) => Array.isArray(raw) && raw.includes(k))
export function recordDispatches(p, g) {
  if (g.mode !== 'earth' || g.outcome !== 'extracted' || !g.earth?.locals) return
  for (const a of g.earth.locals) {
    const id = dispatchKey(g.earth.id, a.code)
    if (a.filed && a.taken && g.earth.recovered.includes(a.code) && !p.dispatches.includes(id))
      p.dispatches.push(id)
  }
}
