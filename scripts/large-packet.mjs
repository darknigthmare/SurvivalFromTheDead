import { deltaRows } from './formation-delta.mjs'
// En grand salon, un objet visible sur 50 écrans n'est sérialisé qu'une
// fois par diffusion. Les listes restent filtrées pour chaque observateur.
// L'identité de l'objet est la clé, jamais son numéro d'affichage.
export function largePacket(state, cache, history = null) {
  const { mates, actors, crates, vehicles, destructibles, ...personal } = state
  const pack = (value) => {
    let raw = cache.get(value)
    if (raw === undefined) {
      raw = JSON.stringify(value)
      cache.set(value, raw)
    }
    return raw
  }
  if (history) {
    // WebSocket transmet dans l'ordre. Seules les références effectivement
    // envoyées sur cette connexion peuvent remplacer un objet inchangé.
    const lists = { mates, actors, crates }
    const parts = []
    for (const [k, list] of Object.entries(lists)) {
      if (history.version === 2) {
        parts.push('"' + k + '":[' + deltaRows(list, cache, history, k) + ']')
        continue
      }
      const previous = history[k]
      const current = new Map()
      const entries = list.map((item) => {
        const raw = pack(item)
        if (!Number.isInteger(item.id)) return raw
        current.set(item.id, raw)
        return previous?.get(item.id) === raw ? String(item.id) : raw
      })
      history[k] = current
      parts.push('"' + k + '":[' + entries.join(',') + ']')
    }
    for (const [k, values] of Object.entries({ vehicles, destructibles, insert: state.insert })) {
      delete personal[k]
      const raw = pack(values ?? null)
      if (history[k] !== raw) parts.push('"' + k + '":' + raw)
      history[k] = raw
    }
    return (
      '{"type":"frame","patch":' +
      (history.version === 2 ? '2' : '1') +
      ',"state":' +
      JSON.stringify(personal).slice(0, -1) +
      ',' +
      parts.join(',') +
      '}}'
    )
  }
  const fields = JSON.stringify(personal).slice(0, -1)
  return (
    '{"type":"frame","state":' +
    fields +
    ',"mates":[' +
    mates.map(pack).join(',') +
    '],"actors":[' +
    actors.map(pack).join(',') +
    '],"crates":[' +
    crates.map(pack).join(',') +
    '],"vehicles":' +
    pack(vehicles) +
    ',"destructibles":' +
    pack(destructibles) +
    '}}'
  )
}
