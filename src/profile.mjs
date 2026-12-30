import { reports } from './mission.mjs'
export const modes = {
  classic: [
    'Survie classique',
    'Solo  ·  PvPvE',
    'Affrontez sept rivaux IA et les infectés. Partez avec le butin ou restez le dernier en vie.',
  ],
  signal: [
    'Signal perdu',
    'Opération  ·  PvE',
    'Sous l’orage, retrouvez la boîte noire de l’épave au nord-ouest. Transmettez son contenu au relais puis évacuez. Trois archives à rapporter.',
  ],
  royale: [
    'Dernier survivant',
    'Solo  ·  Battle royale',
    'Aucune évacuation anticipée. Survivez aux sept rivaux IA et à la horde pour conserver votre butin.',
  ],
  horde: [
    'Nuit des hordes',
    'Solo  ·  PvE',
    'Sans adversaire humain. Éliminez douze infectés pour débloquer les points d’extraction.',
  ],
  hardcore: [
    'Survie extrême',
    'Solo  ·  Hardcore',
    'Un chargeur de réserve, un soin, aucune plaque au départ. Sans radar ni viseur central. Les renforts et le lot restent au refuge.',
  ],
}
export const contracts = [
  ['Baptême du feu', 'Éliminer 5 infectés', 'infected', 5, 120],
  ['Retour au bercail', 'Réussir une extraction', 'evacs', 1, 150],
  ['Marchand de fortune', 'Rapporter 300 crédits de butin', 'loot', 300, 240],
  ['Mercenaire', 'Éliminer 3 rivaux', 'rivals', 3, 300],
  ['Seul au monde', 'Remporter une victoire en dernier survivant', 'wins', 1, 500],
  ['Nettoyage de nuit', 'S’extraire en mode Nuit des hordes', 'night', 1, 400],
  ['Le dernier passeur', 'S’extraire en bateau depuis l’embarcadère', 'boats', 1, 220],
  ['Fréquence de secours', 'Transmettre puis rapporter une archive', 'archives', 1, 180],
  ['Écoute clandestine', 'Rapporter les trois archives de Massilia', 'archives', 3, 480],
  ['Sous douane', 'Sortir par le bunker des douanes', 'bunkers', 1, 300],
  ['Au strict minimum', 'Survivre en mode extrême', 'hardcore', 1, 420],
]
export const upgrades = {
  vest: ['Plaques balistiques', '+25 d’armure au prochain départ', 80],
  kit: ['Trousse de terrain', '+2 soins au prochain départ', 60],
  insurance: [
    'Assurance',
    'En cas de mort, récupérez les plaques achetées ou, à défaut, la trousse. Nécessite un renfort.',
    45,
  ],
}
export const initialBindings = {
  forward: 'KeyW',
  left: 'KeyA',
  back: 'KeyS',
  right: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  use: 'KeyE',
  heal: 'KeyH',
  reload: 'KeyR',
  melee: 'KeyF',
  map: 'KeyM',
  view: 'KeyV',
  ration: 'KeyC',
  bag: 'KeyB',
  decoy: 'KeyG',
  torch: 'KeyT',
}
const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0)
export function profile(data = {}) {
  const p = {
    credits: 250,
    games: 0,
    wins: 0,
    evacs: 0,
    infected: 0,
    rivals: 0,
    loot: 0,
    night: 0,
    boats: 0,
    archives: 0,
    bunkers: 0,
    hardcore: 0,
    insurance: false,
    mode: 'classic',
    weapon: 'rifle',
    vest: false,
    kit: false,
    claimed: [],
    settings: {
      volume: 65,
      muted: false,
      sensitivity: 50,
      fov: 72,
      quality: 'auto',
      motion: true,
      flashes: true,
      radar: true,
      help: true,
      contrast: false,
      third: false,
      keys: { ...initialBindings },
    },
  }
  if (!data || typeof data !== 'object') return p
  for (const k in p) {
    if (typeof p[k] === 'number' && k in data) p[k] = count(data[k])
    if (typeof p[k] === 'boolean') p[k] = data[k] === true
  }
  if (Object.hasOwn(modes, data.mode)) p.mode = data.mode
  if (['smg', 'shotgun', 'rifle'].includes(data.weapon)) p.weapon = data.weapon
  if (Array.isArray(data.claimed)) p.claimed = data.claimed.filter(Number.isInteger)
  const s = data.settings && typeof data.settings === 'object' ? data.settings : {}
  for (const k in p.settings) {
    if (typeof p.settings[k] === 'boolean' && typeof s[k] === 'boolean') p.settings[k] = s[k]
    if (typeof p.settings[k] === 'number' && k in s) p.settings[k] = Math.min(100, count(s[k]))
  }
  if (['auto', 'low', 'high'].includes(s.quality)) p.settings.quality = s.quality
  p.settings.fov = Math.max(55, p.settings.fov)
  const keys = Object.keys(initialBindings).map((k) => s.keys?.[k] ?? initialBindings[k])
  // A pre-lamp profile can already have assigned T to another action.
  if (!s.keys?.torch && keys.slice(0, -1).includes('KeyT'))
    keys[keys.length - 1] = Array.from('LJKNUIOXQWERTYASDFGHZCVB', (letter) => 'Key' + letter).find(
      (code) => !keys.includes(code),
    )
  if (
    new Set(keys).size === keys.length &&
    keys.every((k) => /^(Key[A-OQ-Z]|Digit[0-9]|Space|ShiftLeft|ShiftRight)$/.test(k))
  )
    Object.keys(initialBindings).forEach((k, i) => (p.settings.keys[k] = keys[i]))
  return p
}
export function claim(p, index) {
  const c = contracts[index]
  if (!c || p.claimed.includes(index) || p[c[2]] < c[3]) return
  p.credits += c[4]
  p.claimed.push(index)
}
export function buy(p, item) {
  const cost = upgrades[item]?.[2]
  if (item === 'insurance' && !p.vest && !p.kit) return
  if (!cost || p[item] || p.credits < cost) return
  p[item] = true
  p.credits -= cost
}
export function loadout(p) {
  const hard = p.mode === 'hardcore'
  return {
    weapon: p.weapon,
    mode: p.mode,
    archive: p.archives,
    armor: hard ? 0 : p.vest ? 50 : 25,
    medkits: hard ? 1 : p.kit ? 4 : 2,
  }
}
export function commitEquipment(p, g) {
  if (g.mode !== 'hardcore') {
    if (p.insurance) g.insured = p.vest ? 'vest' : p.kit ? 'kit' : null
    p.insurance = p.vest = p.kit = false
  }
  p.games++
}
export function record(p, g) {
  if (!g.outcome || g.recorded) return
  g.recorded = true
  const won = g.outcome === 'victory',
    evac = g.outcome === 'extracted'
  let recovered, archive
  if (g.outcome === 'dead' && ['vest', 'kit'].includes(g.insured)) {
    p[g.insured] = true
    recovered = upgrades[g.insured][0]
  }
  if ((won || evac) && g.mission?.transmitted) {
    archive = reports[g.mission.chapter]
    if (archive && p.archives < Number.MAX_SAFE_INTEGER) ++p.archives
  }
  if ((won || evac) && g.mode === 'hardcore') ++p.hardcore
  if (evac && g.extraction?.exit.kind === 'bunker') ++p.bunkers
  if (won) ++p.wins
  if (evac) ++p.evacs
  if (evac && g.extraction?.exit.kind === 'boat') ++p.boats
  if (evac && g.mode === 'horde') ++p.night
  p.infected += g.player.infectedKills
  p.rivals += g.player.rivalKills
  const secured = won || evac ? g.player.loot : 0
  p.loot += secured
  const bonus = won ? 200 : evac ? 50 : 0
  p.credits += secured + bonus
  return { secured, bonus, recovered, archive }
}
