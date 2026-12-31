import { profile } from './profile.mjs'
import {
  loadStash,
  saveStash,
  prepareLoadout,
  empty,
  settleRaid,
  describe,
  STASH_KEY,
} from './scavenger-raid.mjs'

const key = 'sftd.profile.v1'
function decode(raw) {
  if (!raw) return null
  const data = JSON.parse(raw)
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Profil invalide')
  return data
}

export function openStorage(storage) {
  let data,
    previous,
    storedStash,
    warning = '',
    readOnly = false,
    backup = false
  try {
    storedStash = storage.getItem(STASH_KEY)
    previous = storage.getItem(key)
    data = decode(previous)
    backup = !!data
    if (data?.version > 1) {
      readOnly = true
      warning = 'Profil plus récent détecté. Sauvegarde désactivée pour cette session.'
    }
  } catch {
    try {
      data = decode(storage.getItem(key + '.bak'))
    } catch {}
    warning = data
      ? 'Profil restauré depuis la dernière copie.'
      : 'Profil indisponible. Nouvelle session locale.'
  }

  // Never write a stale copy back over another tab's profile or inventory.
  function current() {
    if (readOnly) return false
    try {
      if (storage.getItem(key) === previous && storage.getItem(STASH_KEY) === storedStash) return true
      state.warning = 'Sauvegarde modifiée ailleurs. Rechargez la page pour la retrouver.'
      readOnly = true
    } catch {
      state.warning = 'Stockage indisponible. Progression limitée à cette session.'
    }
    return false
  }
  function persistStash(next) {
    if (!current() || !saveStash(storage, next)) return false
    storedStash = JSON.stringify(next)
    return true
  }
  const state = {
    profile: profile(data),
    stash: loadStash(storage),
    warning,
    isNew: !data,
    save() {
      if (!current()) return false
      const next = JSON.stringify({ ...this.profile, version: 1 })
      if (next === previous) return true
      try {
        if (backup) storage.setItem(key + '.bak', previous)
        storage.setItem(key, next)
        previous = next
        backup = true
        return true
      } catch {
        return false
      }
    },
    prepareWithdrawal() {
      const original = this.stash
      const plan = prepareLoadout(original)
      const available = !empty(plan.raid.bag)
      return {
        raid: plan.raid,
        commit: () => {
          if (!available || this.stash !== original || !persistStash(plan.stash)) return false
          this.stash = plan.stash
          return true
        },
      }
    },
    settle(raid, outcome) {
      const items = describe(raid.bag)
      const next = settleRaid(raid, this.stash, outcome)
      if (!next) return { items, notice: 'Transfert impossible. Vérifiez la capacité de la réserve.' }
      this.stash = next
      const ok = outcome === 'dead' || persistStash(next)
      return { items, notice: ok ? '' : 'Stockage indisponible. Le butin reste dans cette session.' }
    },
  }
  return state
}
