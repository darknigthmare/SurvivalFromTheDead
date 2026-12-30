import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'

const names = ['games', 'evacs', 'kills', 'credits', 'trains']
function parse(raw) {
  const value = JSON.parse(raw)
  if (
    value.version !== 1 ||
    !names.every((k) => Number.isSafeInteger(value[k]) && value[k] >= 0) ||
    typeof value.last !== 'string'
  )
    throw Error('Profil invalide')
  return value
}
export function accountsAt(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  // Les références privées sont envoyées uniquement au serveur de jeu choisi.
  // Elles ne figurent ni dans les noms de fichier ni dans les trames de simulation.
  function open(token) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return
    const hash = createHash('sha256').update(token).digest('hex')
    const path = join(dir, hash + '.json')
    const id = hash.slice(0, 8).toUpperCase()
    function load() {
      if (!existsSync(path) && !existsSync(path + '.bak'))
        return { version: 1, games: 0, evacs: 0, kills: 0, credits: 0, trains: 0, last: '' }
      try {
        return parse(readFileSync(path, 'utf8'))
      } catch {
        return { ...parse(readFileSync(path + '.bak', 'utf8')), restored: true }
      }
    }
    function summary() {
      const { last, ...stats } = load()
      return { ...stats, id }
    }
    function settle(matchId, game, p) {
      const state = load()
      if (!game.outcome || state.last === matchId) return summary()
      const win = game.outcome === 'extracted' && !p.left
      const data = {
        version: 1,
        last: matchId,
        games: state.games + 1,
        evacs: state.evacs + Number(win),
        kills: state.kills + p.infectedKills,
        credits: state.credits + (win ? p.loot + 50 : 0),
        trains: state.trains + Number(win && game.extraction?.exit?.kind === 'train'),
      }
      const tmp = join(dir, randomUUID() + '.tmp')
      const text = JSON.stringify(data)
      parse(text)
      writeFileSync(tmp, text, { mode: 0o600, flag: 'wx', flush: true })
      if (!state.restored && existsSync(path)) copyFileSync(path, path + '.bak')
      renameSync(tmp, path)
      return summary()
    }
    return { id: hash, summary, settle }
  }
  return { open }
}
