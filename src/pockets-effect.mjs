// Ce que change une pièce, lu dans les vrais réglages : trois effets au plus.
const traits = [
  ['zoom', 'Grossissement', 1], ['spread', 'Dispersion', -1], ['kick', 'Recul', -1], ['ads', 'Visée', 1],
  ['noise', 'Bruit', -1], ['mag', 'Chargeur', 1], ['range', 'Portée', 1], ['reload', 'Rechargement', -1], ['hip', 'Tir à la hanche', -1],
]
export function effect(a, b) {
  const list = traits
    .map(([key, name, good]) => ({ name, good, d: Math.round((b[key] / a[key] - 1) * 100) }))
    .filter((t) => Number.isFinite(t.d) && Math.abs(t.d) >= 2)
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d))
    .slice(0, 3)
    .map(({ name, good, d }) => `<span class="${d * good > 0 ? 'gain' : 'short'}">${name} ${d > 0 ? '+' : '−'}${Math.abs(d)} %</span>`)
  if (!a.laser && b.laser) list.unshift('<span class="gain">Laser</span>')
  if (!a.bipod && b.bipod) list.unshift('<span class="gain">Appui</span>')
  return list.join(' · ') || 'Confort de tir'
}
