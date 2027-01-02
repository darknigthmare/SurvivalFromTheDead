import { bestExit, exitBonus } from './port-routes.mjs'
import { threat } from './tension.mjs'

// Partir maintenant ou continuer : ce que le sac vaut, ce que la sortie
// ajoute et ce que la rue prépare. Aucune de ces valeurs n'est estimée.
export function readWager(g) {
  // La Survie extrême ne s'affiche pas : elle s'écoute.
  const danger = g.phase === 'ground' && g.mode !== 'hardcore' ? threat(g) : null
  if (!danger) return null
  const bag = g.player.loot ?? 0
  const exit = g.extraction
    ? { name: g.extraction.exit.name, bonus: exitBonus(g) }
    : bestExit(g)
  return {
    bag,
    bonus: exit?.bonus ?? 0,
    exit: exit?.bonus ? exit.name : '',
    level: danger.level,
    threat: danger.text,
    text: `SAC ${bag}${exit?.bonus ? ' +' + exit.bonus : ''} CR   /   MENACE ${danger.text}`,
  }
}
