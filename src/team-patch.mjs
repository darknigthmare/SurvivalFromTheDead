// Une connexion rétablie commence par une trame intégrale. Aucune
// référence de l'ancien hôte n'est supposée connue du nouveau.
export function unpackFormation(state, history) {
  for (const key of ['mates', 'actors', 'crates']) {
    const known = history[key]
    const latest = new Map()
    state[key] = state[key].map((item) => {
      const row = typeof item === 'number' ? known?.get(item) : item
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
