import { allotment } from './weapon-catalog.mjs'
import { patrolAction, patrolTick } from './relay-aftermath.mjs'
import { soak } from './microclimate.mjs'
import { connected, switchable } from './outer-port.mjs'
import { atCustoms } from './operations.mjs'
import { advanceHazards } from './hazards.mjs'
import { wreck, relays, bunker } from './world-layout.mjs'
import { clamp, clear, distance } from './sim-space.mjs'

// Les archives se débloquent dans l'ordre. Chacune donne un autre point
// de transmission et un autre trajet vers les secours.
export const reports = [
  {
    title: 'Le manifeste',
    faction: 'Last Horizon',
    time: '05 h 42',
    ...relays[0],
    text: 'On nous a donné douze noms pour onze brancards. Le douzième passager figure aussi sur la liste des pilotes. J’ai reconnu sa voix dans la soute, alors qu’il me parlait encore depuis le cockpit.',
  },
  {
    title: 'La consigne',
    faction: 'Continuity',
    time: '06 h 17',
    ...relays[1],
    text: 'Ordre reçu avant le premier appel de détresse. Fermer le port, couper les relais. Pourtant la bande du cargo tourne toujours. Sur le canal de secours, quelqu’un demande qu’on laisse la piste libre pour un second vol.',
  },
  {
    title: 'Deux vols',
    faction: 'Les Remnants',
    time: '07 h 03',
    ...relays[2],
    text: 'La tour a effacé les noms, pas les horaires. Le cargo tombé sur le quai avait déjà atterri hier soir. Celui qui nous a largués ce matin porte le même matricule. Nous gardons une copie dans le bunker des douanes.',
  },
]
export { bunker }
export const sendTime = 6
export const signalRadius = 4
export const signalMode = (g) => g?.mode === 'signal' || atCustoms(g)
export function initMission(g, archive) {
  if (g.mode === 'hardcore') {
    g.player.armor = 0
    g.player.medkits = 1
    g.player.reserve = allotment(g.weapon, 0.4) - g.player.ammo
  }
  g.mission = {
    chapter: Number.isSafeInteger(archive) && archive >= 0 ? archive % reports.length : 0,
    recovered: false,
    transmitting: false,
    transmitted: false,
    progress: 0,
  }
  g.weather = { rain: signalMode(g) ? 1 : 0, flash: 0, next: 8, thunder: null }
}
export function objective(g) {
  const m = g?.mission
  if (!m || m.transmitted) return null
  return m.recovered ? reports[m.chapter] : wreck.radio
}
export function canExtract(g, exit) {
  if (exit?.kind === 'yard' && (!switchable(g) || !connected(g))) return false
  if (atCustoms(g)) {
    if (g.phase === 'ground') return exit === bunker && !!g.mission.transmitted
    return (
      g.phase === 'bunker' &&
      !!g.vault?.dossier &&
      (exit?.kind === 'drain' || (exit?.kind === 'freight' && !g.vault.closed))
    )
  }
  if (['factions', 'infected'].includes(g.mode)) return false
  if (g.mode === 'rescue' && g.sos?.phase !== 'saved') return false
  if (g.mode === 'endless' && (g.phase === 'ground' ? g.wave : (g.portWave ?? 0)) < 4) return false
  if (g.mode === 'royale' || (g.mode === 'horde' && g.player.infectedKills < g.quota)) return false
  if (g.mode === 'siege' && g.siege?.remaining !== 0) return false
  if (signalMode(g) || exit?.kind === 'bunker') return !!g.mission.transmitted
  return true
}
function announce(g, text, type = 'message') {
  g.events.push({ type, text })
}
function alarm(g, point, seconds) {
  g.noise = { x: point.x, z: point.z, until: g.time + seconds }
}
function near(g, p, point, range = 2.6) {
  return distance(p, point) <= range && clear(p, point, 1.35, 1, 0, g)
}
export function missionInteract(g, input) {
  const m = g.mission,
    p = g.player
  if (m.transmitting) return true
  const point = objective(g)
  if (point && near(g, p, point)) {
    if (!input.use)
      g.prompt = { action: 'use', text: m.recovered ? 'Transmettre les données' : 'Prendre la boîte noire' }
    else if (!m.recovered) {
      m.recovered = true
      announce(g, 'Boîte noire · Rejoignez le relais', 'recorder')
    } else {
      m.transmitting = true
      alarm(g, point, sendTime)
      announce(g, 'Relais actif · Défendez la liaison', 'radio')
    }
    return true
  }
  if (g.followup && patrolAction(g, input)) return true
  if (m.transmitted && canExtract(g, bunker) && near(g, p, bunker)) {
    if (!input.use)
      g.prompt = {
        action: 'use',
        text: atCustoms(g) ? 'Descendre au bunker · Sans retour' : 'Déverrouiller le bunker',
      }
    else {
      g.extraction = { exit: bunker, progress: 0 }
      alarm(g, bunker, 8)
      announce(g, 'Sas en ouverture · Tenez la position', 'door')
    }
    return true
  }
  return false
}
export function missionStep(g, dt) {
  const w = g.weather,
    t = g.phaseTime,
    m = g.mission
  const cycle = (t + (g.regional?.seconds ?? 0)) % 120
  w.rain = signalMode(g) ? 1 : clamp(Math.min((cycle - 45) / 12, (105 - cycle) / 12), 0, 1)
  soak(w, dt)
  if (w.rain > 0.6 && t >= w.next) {
    w.next = t + 12 + (g.seed % 9)
    w.flash = 1
    w.thunder = t + 1.5
  } else w.flash = Math.max(0, w.flash - dt * 1.65)
  if (w.thunder !== null && t >= w.thunder) {
    w.thunder = null
    g.events.push({ type: 'thunder' })
  }
  advanceHazards(g, dt)
  if (g.followup) patrolTick(g, dt)
  if (!m.transmitting) return
  const point = reports[m.chapter]
  if (!near(g, g.player, point, signalRadius)) {
    m.transmitting = false
    m.progress = 0
    announce(g, 'Liaison perdue · Relancez le relais')
  } else {
    m.progress = Math.min(1, m.progress + dt / sendTime)
    if (m.progress >= 1 - 1e-8) {
      m.transmitting = false
      m.transmitted = true
      m.progress = 1
      announce(
        g,
        atCustoms(g)
          ? 'Accès obtenu · Sas S des douanes'
          : g.mode === 'royale'
            ? 'Archive décodée · Survivez'
            : 'Accès au bunker obtenu · Évacuez',
        'radio',
      )
    }
  }
}
