import { strikes } from './infected-attack.mjs'

export const families = Object.keys(strikes)
export const familyNames = {
  walker: 'Rôdeur',
  runner: 'Coureur',
  brute: 'Brute',
  armored: 'Blindé',
  sleeper: 'Dormeur',
  screamer: 'Hurleur',
  climber: 'Grimpeur',
  nocturnal: 'Nocturne',
}
export function readDodges(data) {
  const count = (n, max = 1e9) => (Number.isSafeInteger(n) ? Math.min(max, Math.max(0, n)) : 0)
  return Object.fromEntries(
    families.map((kind) => {
      const row = data?.[kind],
        attempts = count(row?.attempts),
        evaded = count(row?.evaded, attempts)
      return [kind, { attempts, evaded, best: count(row?.best, evaded) }]
    }),
  )
}
