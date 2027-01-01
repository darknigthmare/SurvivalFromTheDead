import { gunIds, readMods, standard, tuned, weapons } from './armory.mjs'

export const planSlots = [0, 1, 2]
export const planLimit = 24
const planName = (value) =>
  typeof value === 'string'
    ? Array.from(
        value
          .normalize('NFC')
          .replace(/[\p{Cc}\p{Cf}]/gu, '')
          .trim()
          .replace(/\s+/gu, ' '),
      )
        .slice(0, planLimit)
        .join('')
    : ''

// Each slot keeps the nine attachment digits only. No derived stats or
// network fields survive a profile import, even for an old five-digit code.
export function readPlans(raw) {
  const clean = {}
  if (!raw || typeof raw !== 'object') return clean
  for (const id of gunIds) {
    if (!Object.hasOwn(raw, id) || !Array.isArray(raw[id])) continue
    const entries = planSlots.map((i) => {
      const row = raw[id][i]
      const name = planName(row?.name)
      if (!name) return null
      const code = row.code === standard ? standard : readMods({ [id]: row.code })[id]
      return code ? { name, code } : null
    })
    if (entries.some(Boolean)) clean[id] = entries
  }
  return clean
}

export function changePlan(p, index, action, text) {
  const id = p.weapon
  if (!planSlots.includes(index) || !Object.hasOwn(weapons, id)) return false
  const rows = readPlans(p.plans)[id] ?? planSlots.map(() => null)
  const prior = rows[index]
  if (!prior && action !== 'save') return false
  if (action === 'load') {
    p.mods = readMods({ ...p.mods, [id]: prior.code })
    return true
  }
  if (action === 'remove') rows[index] = null
  else if (action === 'save' || action === 'rename') {
    const name = planName(text)
    if (
      !name ||
      rows.some((r, i) => i !== index && r && r.name.toLocaleLowerCase('fr') === name.toLocaleLowerCase('fr'))
    )
      return false
    rows[index] = { name, code: action === 'save' ? tuned(id, p.mods).code : prior.code }
  } else return false
  p.plans = readPlans({ ...p.plans, [id]: rows })
  return true
}
