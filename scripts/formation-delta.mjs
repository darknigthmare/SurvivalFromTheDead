// Une diffusion possède un cache commun. Chaque joueur conserve uniquement
// les lignes effectivement envoyées sur sa connexion. Les objets imbriqués
// (traumatismes, pose des mains, accessoires) restent mutables en simulation,
// donc on fige leur représentation JSON, jamais la référence de la simulation.
function record(value) {
  const fields = Object.create(null)
  for (const key in value) {
    const v = value[key]
    if (v !== undefined) fields[key] = Number.isFinite(v) ? v : JSON.stringify(v)
  }
  return fields
}
function changes(id, current, previous) {
  let raw = '',
    removed
  for (const key in current) {
    if (previous?.[key] === current[key]) continue
    if (raw) raw += ','
    raw += JSON.stringify(key) + ':' + current[key]
  }
  if (!previous) return '{' + raw + '}'
  for (const key in previous) if (current[key] === undefined) (removed ??= []).push(key)
  if (!raw && !removed) return String(id)
  return '[' + id + ',{' + raw + '}' + (removed ? ',' + JSON.stringify(removed) : '') + ']'
}
export function deltaRows(list, cache, history, key) {
  const rows = (cache.rows ??= new Map())
  const prior = history[key],
    next = new Map()
  const parts = []
  for (const item of list) {
    const id = item.id
    if (!Number.isInteger(id)) {
      parts.push(JSON.stringify(item))
      continue
    }
    let slot = rows.get(item)
    if (!slot) {
      slot = { fields: record(item), encoded: new Map() }
      rows.set(item, slot)
    }
    next.set(id, slot.fields)
    const prev = prior?.get(id)
    let wire = slot.encoded.get(prev)
    if (wire === undefined) {
      wire = changes(id, slot.fields, prev)
      slot.encoded.set(prev, wire)
    }
    parts.push(wire)
  }
  // On abandonne les identifiants sortis du champ de visibilité. Une
  // réapparition repartira d'une ligne complète, comme une reconnexion.
  history[key] = next
  return parts.join(',')
}
