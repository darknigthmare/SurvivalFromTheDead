import { defaultBlade, issueBlade } from './blade-catalog.mjs'
import { defaultGrenade, readGrenade } from './throwable-catalog.mjs'
import { exitBonus } from './port-routes.mjs'
import { casesOf, records } from './aster-record.mjs'
import { knownDispatches, recordDispatches } from './earth-records.mjs'
import { readBattle, debrief } from './relay-aftermath.mjs'
import { AUTO, rescueHeight } from './deployment.mjs'
import { saveEntrances } from './yard-memory.mjs'
import { readDodges } from './dodge-record.mjs'
import { promote, recount } from './careers.mjs'
import { readPlans } from './weapon-plans.mjs'
import { readMods, issueGun } from './armory.mjs'
import { channels } from './channels.mjs'
import { lastBag, readIdentity, tracksIdentity } from './identity.mjs'
import { readBase } from './base.mjs'
import { readWitness, recordWitness } from './dispatch-layout.mjs'
import { commitParcels } from './refuge-return.mjs'
import { reports } from './mission.mjs'
export const modes = {
  classic: [
    'Survie classique',
    'Solo  ·  PvPvE',
    'Affrontez sept rivaux IA et les infectés. Partez avec le butin ou restez le dernier en vie.',
  ],
  tokyo: [
    'Neon Graveyard',
    'Tokyo  ·  Nuit',
    'Rallumez la gare. Choisissez le diesel ou le détour par la clinique. Rattrapez la dernière rame de la voie 3.',
  ],
  earth: [
    'Terre 1:1',
    'Opération  ·  Monde',
    'Quatre secteurs terrestres. Récupérez deux signaux et ralliez la zone d’évacuation sur des rues à échelle réelle.',
  ],
  paris: [
    'Last Republic',
    'Solo · Paris',
    'Récupérez le récepteur de Jules, recalez une fréquence et rejoignez la vedette. Les souterrains relient le boulevard, le passage et le quai.',
  ],
  alps: [
    'White Death',
    'Opération · Alpes',
    'Retrouvez Noor à l’infirmerie, récupérez le registre à l’observatoire et évacuez ensemble. Restez près des braseros pour tenir dans la neige.',
  ],
  bunker: [
    'Dernière consigne',
    'Opération · Douanes',
    'Transmettez la boîte noire. Franchissez le sas des douanes, alimentez le laboratoire et ramenez le dossier avant l’effondrement.',
  ],
  signal: [
    'Signal perdu',
    'Opération  ·  PvE',
    'Sous l’orage, retrouvez la boîte noire de l’épave au nord-ouest. Transmettez son contenu au relais puis évacuez. Trois archives à rapporter.',
  ],
  factions: [
    'Guerre de factions',
    'Solo · 4 contre 4 avec IA',
    'Combattez avec les Remnants. Contrôlez le poste central pendant 25 secondes ou éliminez toute la patrouille de Black Meridian.',
  ],
  infected: [
    'Infecté',
    'Solo · Mutant',
    'À l’atterrissage, devenez un coureur. Blessez au moins un rival puis éliminez les sept avec la horde en 150 secondes.',
  ],
  zero: [
    'Ground Zero',
    'Solo · Sans équipement',
    'Aucune munition, trousse ou protection de départ. Utilisez le corps à corps et fouillez le port pour vous équiper.',
  ],
  rescue: [
    'Sauvetage',
    'Solo · Escorte',
    'Choisissez un contact du réseau d’urgence. Escortez-le au point SOS, tenez cinq secondes et évacuez.',
  ],
  endless: [
    'Sans répit',
    'Solo · Survie sans fin',
    'Des vagues de plus en plus rapides. Partez à partir de la vague 4 ou risquez tout pour un nouveau record.',
  ],
  siege: [
    'Siège de Massilia',
    'Solo  ·  Mégahorde',
    'Survivez à trois vagues pendant une minute. Construisez des barricades avec trois pièces puis évacuez.',
  ],
  coop: [
    'Escouade',
    'Réseau · 2 à 8 joueurs',
    'Expédition à 2–4 avec trois vols au choix, ou affrontement à deux équipes de 1 à 4. Serveur de jeu requis.',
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
    'Un chargeur de réserve, un soin, aucune plaque au départ. Sans radar ni viseur central. Vos balles mettent un temps à arriver. Les renforts et le lot restent au refuge.',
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
  ['Dernier rempart', 'S’extraire après le siège', 'sieges', 1, 460],
  ['Tous à bord', 'Réussir une extraction en escouade', 'teamWins', 1, 240],
  [
    'Reconnaissance',
    'Visiter quatre nouveaux sites puis revenir en vie, en une ou plusieurs sorties',
    'explored',
    4,
    320,
  ],
  ['Carburant précieux', 'Parcourir 150 m au volant en une ou plusieurs sorties', 'mileage', 150, 240],
  ['Dernière rame', 'Quitter la ville en métro', 'trains', 1, 330],
  ['Le dernier verrou', 'Repousser l’attaque du refuge', 'watches', 1, 220],
  ['Une seconde chance', 'Extraire après une injection d’antidote', 'cured', 1, 160],
  ['Radio libre', 'Sécuriser le Poste Nord en équipe et évacuer', 'defenses', 1, 320],
  ['Correspondance', 'Quitter Saint-Roch en escouade', 'departures', 1, 380],
  ['Frères d’armes', 'Réussir une extraction après un sauvetage en équipe', 'saves', 1, 250],
  ['Dead Identity', 'Récupérer son ancien sac et revenir en vie', 'identities', 1, 390],
  ['Ligne ouverte', 'Ramener le témoignage d’un contact', 'reports', 1, 240],
  ['Radio mondiale', 'Réunir sept témoignages des factions', 'reports', 7, 950],
  ['Tenir la digue', 'Atteindre la vague 8 dans Sans répit', 'bestWave', 8, 350],
  ['Les Hautes-Terres', 'Évacuer depuis le fort ou Bellevue', 'uplands', 1, 310],
  ['Passagers clandestins', 'Sauver quatre passagers lors des vols et revenir en vie', 'rescued', 4, 360],
  ['Mécano du ciel', 'Réussir une extraction par hydravion', 'flyouts', 1, 290],
  ['Voie libre', 'Évacuer en convoi', 'convoys', 1, 260],
  ['Les gyrophares', 'Secourir une personne dans une ambulance et évacuer', 'medevacs', 1, 310],
  ['Dernière consigne', 'Extraire le dossier du laboratoire des douanes', 'vaults', 1, 460],
  ['Sous les décombres', 'Rapporter aussi les preuves du bunker', 'evidence', 1, 360],
  ['White Death', 'Quitter les Alpes avec Noor', 'alpine', 1, 460],
  ['Dernière cabine', 'Emprunter la télécabine avec Noor', 'cable', 1, 350],
  ['Retour de flamme', 'Gagner un affrontement entre deux escouades', 'duels', 1, 300],
  [
    'Équipe de secours',
    'Revenir après un vol humanitaire en escouade avec deux blessés secourus',
    'aidCrew',
    1,
    300,
  ],
  ['Rien à déclarer', 'Évacuer en Ground Zero', 'light', 1, 240],
  ['L’appel', 'Gagner en Infecté', 'hunts', 1, 340],
  ['Remnants', 'Gagner la Guerre de factions', 'patrols', 1, 260],
  ['Contre-courant', 'Évacuer après une migration sur l’A7', 'crossings', 1, 260],
  ['Sous voile', 'Ouvrir en manuel en HALO puis survivre à la sortie', 'manualDrops', 1, 220],
  ['Radio Lutèce', 'S’extraire de Paris avec le récepteur de Jules', 'capital', 1, 450],
  ['Stéréo', 'Revenir de Paris avec les deux fréquences', 'duplex', 1, 360],
  ['Cordée', 'Quitter la montagne en escouade', 'teamAlps', 1, 400],
  ['Cellule de crise', 'Récupérer le dossier des douanes en escouade', 'teamVault', 1, 400],
  ['Du ciel aux urgences', 'Confier un blessé d’Aster 07 à Saint-Roch', 'admissions', 1, 330],
  ['La Terre répond', 'Relier les quatre secteurs de Terre 1:1', 'network', 4, 1250],
  ['Rive droite', 'Activer le poste de coordination et partir au nord', 'northBank', 1, 460],
  ['Tous à bord', 'Quitter la rive droite en équipe', 'riverTeam', 1, 650],
  ['Retour de service', 'Former les trois spécialistes au niveau 6', 'veterans', 3, 850],
  [
    'Le vol fantôme',
    'Recouper le registre de Noor, les deux fréquences et les archives C à Monaco',
    'alpineFile',
    3,
    980,
  ],
  ['La ville reprend vie', 'Ouvrir les quatre dépôts de quartier', 'restored', 4, 680],
  ['Dernier service', 'Quitter Tokyo par la voie 3', 'lastTrain', 1, 460],
  ['Sans étincelles', 'Rallumer la gare de Tokyo au fusible puis partir', 'quietRail', 1, 550],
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
  inspect: 'KeyI',
  crouch: 'KeyL',
  leanLeft: 'KeyQ',
  leanRight: 'KeyZ',
  listen: 'KeyO',
  build: 'KeyX',
  antidote: 'KeyJ',
  tablet: 'Digit4',
  carry: 'KeyK',
  aid: 'KeyN',
  speak: 'KeyY',
  radio: 'KeyU',
  grenade: 'Digit3',
  swap: 'Digit2',
  flare: 'Digit5',
}
const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0)
export function profile(data = {}) {
  const p = {
    credits: 250,
    mods: {},
    plans: {},
    dodges: readDodges(data?.dodges),
    vaults: 0,
    evidence: 0,
    alpine: 0,
    cable: 0,
    duels: 0,
    aidCrew: 0,
    admissions: 0,
    ward: [],
    abandoned: 0,
    carePack: false,
    halo: true,
    manualDrops: 0,
    capital: 0,
    duplex: 0,
    teamAlps: 0,
    teamVault: 0,
    light: 0,
    hunts: 0,
    patrols: 0,
    crossings: 0,
    identities: 0,
    intel: [],
    reports: 0,
    channel: 0,
    bestWave: 0,
    uplands: 0,
    rescued: 0,
    flyouts: 0,
    convoys: 0,
    escorts13: 0,
    witness: readWitness(data?.witness),
    battle: readBattle(data?.battle),
    medevacs: 0,
    memory: readIdentity(data?.memory),
    sieges: 0,
    trains: 0,
    watches: 0,
    cured: 0,
    teamWins: 0,
    defenses: 0,
    departures: 0,
    saves: 0,
    explored: 0,
    mileage: 0,
    districts: [],
    base: readBase(data?.base),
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
    flight: 'cargo',
    mode: 'classic',
    sector: 'nyc',
    uplinks: [],
    dispatches: [],
    network: 0,
    alpineFile: 0,
    veterans: 0,
    restored: 0,
    lastTrain: 0,
    quietRail: 0,
    northBank: 0,
    riverTeam: 0,
    weapon: 'rifle',
    blade: defaultBlade,
    grenade: defaultGrenade,
    vest: false,
    kit: false,
    claimed: [],
    settings: {
      volume: 65,
      ambience: 78,
      effects: 90,
      speech: 85,
      spatial: true,
      captions: false,
      palette: 'default',
      muted: false,
      sensitivity: 50,
      fov: 72,
      quality: 'auto',
      autoDeploy: AUTO,
      volumetric: true,
      motion: true,
      flashes: true,
      tracers: true,
      earthNight: true,
      gore: true,
      largeText: false,
      diegetic: true,
      radar: true,
      help: true,
      contrast: false,
      third: false,
      diagnostics: false,
      keys: { ...initialBindings },
    },
  }
  if (!data || typeof data !== 'object') return p
  for (const k in p) {
    if (typeof p[k] === 'number' && k in data) p[k] = count(data[k])
    if (typeof p[k] === 'boolean' && k in data) p[k] = data[k] === true
  }
  recount(p)
  p.ward = records(data.ward)
  p.mods = readMods(data.mods)
  p.plans = readPlans(data.plans)
  p.intel = channels.map((c) => c.index).filter((i) => Array.isArray(data.intel) && data.intel.includes(i))
  p.reports = p.intel.length
  if (!channels[p.channel]) p.channel = 0
  p.districts = ['hospital', 'police', 'market', 'metro'].filter(
    (id) => Array.isArray(data.districts) && data.districts.includes(id),
  )
  p.explored = p.districts.length
  const ids = ['nyc', 'monaco', 'utrecht', 'berlin']
  if (ids.includes(data.sector)) p.sector = data.sector
  p.uplinks = ids.filter((k) => Array.isArray(data.uplinks) && data.uplinks.includes(k))
  p.network = p.uplinks.length
  p.dispatches = knownDispatches(data.dispatches)
  if (Object.hasOwn(modes, data.mode)) p.mode = data.mode
  if (['civil', 'aid'].includes(data.flight)) p.flight = data.flight
  p.weapon = issueGun(data.weapon)
  p.blade = issueBlade(data.blade)
  p.grenade = readGrenade(data.grenade)
  if (Array.isArray(data.claimed)) p.claimed = data.claimed.filter(Number.isInteger)
  const s = data.settings && typeof data.settings === 'object' ? data.settings : {}
  for (const k in p.settings) {
    if (typeof p.settings[k] === 'boolean' && typeof s[k] === 'boolean') p.settings[k] = s[k]
    if (typeof p.settings[k] === 'number' && k in s) p.settings[k] = Math.min(100, count(s[k]))
  }
  if (['protan', 'deutan', 'tritan'].includes(s.palette)) p.settings.palette = s.palette
  if (['auto', 'low', 'high'].includes(s.quality)) p.settings.quality = s.quality
  p.settings.autoDeploy = rescueHeight(s.autoDeploy)
  p.settings.fov = Math.max(55, p.settings.fov)
  const keys = Object.keys(initialBindings).map((k) => s.keys?.[k] ?? initialBindings[k])
  // Réserver d’abord les affectations existantes, puis choisir une touche libre pour chaque nouvelle action.
  for (const action of [
    'torch',
    'build',
    'antidote',
    'tablet',
    'aid',
    'carry',
    'speak',
    'radio',
    'inspect',
    'crouch',
    'leanLeft',
    'leanRight',
    'listen',
    'grenade',
    'swap',
    'flare',
  ]) {
    const i = Object.keys(initialBindings).indexOf(action)
    if (!s.keys?.[action] && keys.some((v, j) => v === keys[i] && j !== i))
      keys[i] = [...Array.from('LJKNUIOXQWERTYASDFGHZCVBM', (letter) => 'Key' + letter), ...Array.from('1234567890', digit => 'Digit' + digit)].find(
        (code) => !keys.includes(code),
      )
  }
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
  const hard = ['hardcore', 'infected', 'zero'].includes(p.mode),
    coop = p.mode === 'coop'
  return {
    weapon: p.weapon,
    blade: p.blade,
    grenade: p.grenade,
    mode: p.mode,
    sector: p.sector,
    ...(p.mode === 'earth' ? { dispatches: p.dispatches, earthNight: p.settings.earthNight } : {}),
    mods: p.mods,
    flight: coop ? 'cargo' : p.flight,
    archive: p.archives,
    witness: readWitness(p.witness),
    channel: p.channel,
    memory: tracksIdentity(p.mode) ? p.memory : null,
    armor: hard ? 0 : !coop && p.vest ? 50 : 25,
    medkits:
      p.mode === 'zero' ? 0 : hard ? 1 : coop ? 2 : (p.kit ? 4 : 2) + Number(p.base.lab) + Number(p.carePack),
  }
}
export function commitEquipment(p, g) {
  commitParcels(p, g)
  if (g.memory) p.memory = null
  if (!['hardcore', 'infected', 'zero', 'coop'].includes(g.mode)) {
    p.carePack = false
    if (p.insurance) g.insured = p.vest ? 'vest' : p.kit ? 'kit' : null
    p.insurance = p.vest = p.kit = false
  }
  p.games++
}
export function record(p, g) {
  if (!g.outcome || g.recorded) return
  g.recorded = true
  recordWitness(p, g)
  recordDispatches(p, g)
  debrief(p, g)
  const won = g.outcome === 'victory',
    evac = g.outcome === 'extracted'
  const admitted = []
  for (const s of casesOf(g)) {
    if (!s.transfer) continue
    if (s.phase === 'saved') {
      admitted.push({id:s.ally?.id,litter:s.transfer.litter})
      ++p.admissions
      p.carePack = true
    } else ++p.abandoned
  }
  if (admitted.length) p.ward = records(admitted)
  let recovered, archive
  if (g.mode === 'endless') p.bestWave = Math.max(p.bestWave, g.portWave ?? 0)
  if (evac && g.sos?.phase === 'saved' && channels[g.sos.index]) {
    if (!p.intel.includes(g.sos.index)) p.intel.push(g.sos.index)
    p.channel = channels.find((c) => !p.intel.includes(c.index))?.index ?? g.sos.index
    p.reports = p.intel.length
  }
  if ((won || evac) && g.halo && g.player?.descent?.openedAt && !g.player.descent.automatic) ++p.manualDrops
  if (evac && g.earth?.recovered.length >= 2 && !p.uplinks.includes(g.earth.id)) {
    p.uplinks.push(g.earth.id)
    p.network = p.uplinks.length
  }
  if (evac && g.tokyo?.called != null) {
    p.lastTrain++
    if (g.tokyo.power === 'B') p.quietRail++
  }
  if (evac && g.paris?.river && g.paris.relayed) {
    ++p.northBank
    if (g.mode === 'coop') ++p.riverTeam
  }
  if (evac && g.paris?.receiver) {
    ++p.capital
    if (g.paris.double) ++p.duplex
  }
  if (evac && g.mode === 'coop' && g.operation === 'alps') ++p.teamAlps
  if (evac && g.mode === 'coop' && g.operation === 'bunker' && g.vault?.dossier) ++p.teamVault
  if (won || evac) p.rescued += count(g.flightReport?.saved)
  if (won && g.duel) ++p.duels
  if (won && g.mode === 'infected') ++p.hunts
  if (won && g.mode === 'factions') ++p.patrols
  if (evac) {
    if (g.mode === 'bunker' && g.vault?.dossier) {
      ++p.vaults
      if (g.vault.optional) ++p.evidence
    }
    if (g.mode === 'alps') {
      ++p.alpine
      if (g.extraction?.exit?.id === 'cable') ++p.cable
    }
    if (g.mode === 'coop' && g.flightReport?.kind === 'aid' && g.flightReport.saved >= 2) ++p.aidCrew
    if (g.mode === 'zero') ++p.light
    if (g.pursuit?.arrivals) ++p.crossings
  }
  if (evac) {
    const exit = g.extraction?.exit
    if (['Toit de Bellevue', 'Piste du fort'].includes(exit?.name)) ++p.uplands
    if (exit?.kind === 'convoy') ++p.convoys
    if (exit?.kind === 'floatplane') ++p.flyouts
    if (g.medevac) ++p.medevacs
  }
  saveEntrances(p.base, g)
  if (g.recoveredIdentity && (won || evac)) ++p.identities
  if (['ground', 'metro', 'heights'].includes(g.deathSite) && tracksIdentity(g.mode)) p.memory = lastBag(g)
  if (g.outcome === 'dead' && ['vest', 'kit'].includes(g.insured)) {
    p[g.insured] = true
    recovered = upgrades[g.insured][0]
  }
  p.mileage += Math.floor(g.driven || 0)
  if (evac && g.mode === 'coop') {
    ++p.teamWins
    if (g.post?.status === 'safe') p.defenses++
    if (g.extraction?.exit.kind === 'train') p.departures++
    if (g.rescues > 0) p.saves++
  }
  if (evac && g.mode === 'siege') ++p.sieges
  if (evac && g.extraction?.exit.kind === 'train') ++p.trains
  if (evac && g.player.trauma?.treated) ++p.cured
  if (won || evac) {
    for (const id of g.visited || []) if (!p.districts.includes(id)) p.districts.push(id)
    p.explored = p.districts.length
  }
  if ((won || evac) && g.mode !== 'coop' && g.mission?.transmitted) {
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
  const bonus = won ? 200 : evac ? 50 + exitBonus(g) : 0
  p.credits += secured + bonus
  return { secured, bonus, recovered, archive, progress: promote(p, g) }
}
