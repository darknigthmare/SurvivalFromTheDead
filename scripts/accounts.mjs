import { randomUUID } from 'node:crypto'
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'

import { catalog, add } from '../src/scavenger-inventory.mjs'
import { exitBonus } from '../src/port-routes.mjs'
import { marketAt } from './market.mjs'
const names = ['games', 'evacs', 'kills', 'credits', 'trains']
export function parseAccount(raw) {
  const value = JSON.parse(raw)
  if (
    value.version !== 1 ||
    !names.every((k) => Number.isSafeInteger(value[k]) && value[k] >= 0) ||
    typeof value.last !== 'string'
  )
    throw Error('Profil invalide')
  value.receipts ??= value.last ? [value.last] : []
  value.locker ??= []
  if (
    !Array.isArray(value.receipts) ||
    !value.receipts.every((id) => typeof id === 'string') ||
    !Array.isArray(value.locker) ||
    !value.locker.every(
      (e) =>
        typeof e?.id === 'string' && Object.hasOwn(catalog, e.item) && Number.isSafeInteger(e.n) && e.n > 0,
    ) ||
    new Set(value.locker.map((e) => e.id)).size !== value.locker.length
  )
    throw Error('Casier invalide')
  return value
}
export function accountsAt(dir, now, store) {
  const parse = parseAccount
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  // Les références privées sont envoyées uniquement au serveur de jeu choisi.
  // Elles ne figurent ni dans les noms de fichier ni dans les trames de simulation.
  function byHash(hash) {
    const path = join(dir, hash + '.json')
    const id = hash.slice(0, 8).toUpperCase()
    function load() {
      market.recover()
      const raw = store?.get(hash + '.json')
      if (store && raw !== undefined) return parse(raw)
      if (store || (!existsSync(path) && !existsSync(path + '.bak')))
        return {
          version: 1,
          games: 0,
          evacs: 0,
          kills: 0,
          credits: 0,
          trains: 0,
          last: '',
          locker: [],
          receipts: [],
        }
      try {
        return parse(readFileSync(path, 'utf8'))
      } catch {
        return { ...parse(readFileSync(path + '.bak', 'utf8')), restored: true }
      }
    }
    function summary() {
      const { last, locker, receipts, issue, issued, orders, ...stats } = load()
      const items = {}
      for (const { item, n } of locker) items[item] = (items[item] || 0) + n
      return { ...stats, id, items }
    }
    function persist(data, state) {
      const tmp = join(dir, randomUUID() + '.tmp')
      const text = JSON.stringify({ ...data, restored: undefined })
      parse(text)
      if (store) return store.set(hash + '.json', text)
      writeFileSync(tmp, text, { mode: 0o600, flag: 'wx', flush: true })
      if (!state.restored && existsSync(path)) copyFileSync(path, path + '.bak')
      renameSync(tmp, path)
    }
    // L'objet disparaît du casier avant de devenir utilisable dans la partie.
    // Le serveur choisit le lot, sa quantité et l'identifiant du retrait.
    function issue(matchId, choice, p) {
      if (typeof choice !== 'string' || (choice !== 'deposit' && !Object.hasOwn(catalog, choice))) return
      const state = load()
      if (state.receipts.includes(matchId) || state.issue === matchId || state.issued?.includes(matchId))
        return
      const stack = state.locker.find((e) => e.item === choice)
      p.locker = true
      if (!stack) return
      const n = Math.min(stack.n, choice === 'ammo' ? 30 : choice === 'parts' ? 3 : 1)
      const bag = { ...p.raid.bag, items: { ...p.raid.bag.items } }
      if (!add(bag, choice, n)) return
      stack.n -= n
      state.locker = state.locker.filter((e) => e.n)
      if (store) state.issued = [...(state.issued ?? []), matchId]
      state.issue = matchId
      persist(state, state)
      p.raid.bag.items = bag.items
      return { item: choice, n }
    }
    function settle(matchId, game, p) {
      const state = load()
      if (!game.outcome || state.receipts.includes(matchId)) return summary()
      const win = game.outcome === 'extracted' && !p.left
      const champion = game.outcome === 'victory' && !p.left
      const locker = state.locker.slice()
      if (win && p.locker)
        for (const [item, n] of Object.entries(p.raid.bag.items)) {
          if (n > 0) locker.push({ id: randomUUID(), item, n })
        }
      const data = {
        ...state,
        version: 1,
        locker,
        receipts: [...state.receipts, matchId],
        last: matchId,
        games: state.games + 1,
        evacs: state.evacs + Number(win),
        kills: state.kills + p.infectedKills,
        credits: state.credits + (win ? p.loot + 50 + exitBonus(game) : champion ? p.loot + 200 : 0),
        wins: (state.wins ?? 0) + Number(champion),
        trains: state.trains + Number(win && game.extraction?.exit?.kind === 'train'),
      }
      persist(data, state)
      return summary()
    }
    return { id: hash, summary, issue, settle, load }
  }
  const market = marketAt(dir, byHash, parse, now, store)
  return store ? { ...market, byHash } : market
}
