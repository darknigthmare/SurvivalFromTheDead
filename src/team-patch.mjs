// Une connexion rétablie commence par une trame intégrale. Aucune
// référence de l'ancien hôte n'est supposée connue du nouveau.
export function unpackFormation(state, history) {
  for (const key of ['mates', 'actors', 'crates']) {
    const known = history[key]
    const latest = new Map()
    state[key] = state[key].map((item) => {
      let row
      if (Array.isArray(item)) {
        const [id, delta, removed] = item
        const base = known?.get(id)
        if (!base) throw Error('Base différentielle inconnue')
        // À l’image des modèles Three.js, une ligne garde son identité
        // jusqu’à sa sortie du champ de visibilité.
        row = Object.assign(base, delta)
        if (removed) for (const field of removed) delete row[field]
      } else row = typeof item === 'number' ? known?.get(item) : item
      if (!row) throw Error('Référence de formation inconnue')
      latest.set(row.id, row)
      return row
    })
    history[key] = latest
  }
  for (const key of ['vehicles', 'destructibles', 'insert']) {
    if (Object.hasOwn(state, key)) history[key] = state[key]
    else state[key] = history[key]
  }
  return state
}
