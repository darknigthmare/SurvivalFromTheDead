import { clear, distance } from './sim-space.mjs'
import { breaker } from './metro-layout.mjs'

export const tape = { code: 'P', name: 'Lire la bande du Fort', x: -46.5, z: 7.69 }
export const pilotDesk = { x: -4.4, z: 2.95 }
export const endings = {
  relay: {
    x: -22,
    z: 38.1,
    code: 'R',
    name: 'Relayer le nom de Samia',
    title: 'Une voix en clair',
    reply: 'Noor · « Le groupe de Samia répond. Ils vont nous guider jusqu’au prochain convoi. »',
    report:
      'La fréquence du second appareil tourne sur le récepteur, à gauche du stand. Les familles peuvent enfin appeler Samia par son nom.',
  },
  seal: {
    x: 22,
    z: 38.1,
    code: 'S',
    name: 'Sceller le registre',
    title: 'Le secret de la ligne 07',
    reply: 'Lina · « La clinique a les coordonnées. Seul ton exemplaire porte encore son nom. »',
    report:
      'Saint-Roch connaît le trajet. Le registre original repose dans un coffret plombé, à gauche du stand. Samia reste anonyme sur les ondes.',
  },
}
const power = { ...breaker, code: 'ϟ', name: 'Réarmer les pompes' }
export function pilotSites(g) {
  const q = g.pilot
  if (!q || g.phase !== 'metro' || g.metro?.aboard || q.choice) return []
  if (!q.played) return [tape]
  return g.metro.power ? Object.values(endings) : [power]
}
export function pilotTarget(g) {
  return pilotSites(g).sort((a, b) => distance(a, g.player) - distance(b, g.player))[0] ?? null
}
export function pilotAction(g, input) {
  const q = g.pilot
  if (!q) return false
  const target = pilotTarget(g)
  const p = g.player
  if (!target || target === power || distance(p, target) > 2.35 || !clear(p, target, 1.46, 1.45, 0, g)) {
    q.task = null
    return false
  }
  if (input.use && !q.task) q.task = { code: target.code, start: g.time }
  if (q.task?.code !== target.code) q.task = null
  const progress = q.task ? Math.min(1, (g.time - q.task.start) / (q.played ? 2.1 : 1.55)) : 0
  g.prompt = {
    action: 'use',
    text: target.name + (q.task ? ' · ' + Math.floor(progress * 100) + ' %' : ' · Rester ici'),
  }
  if (progress < 1) return true
  const say = (text) => g.events.push({ type: 'radio', text })
  q.task = g.prompt = null
  if (!q.played) {
    q.played = true
    say('Samia · « J’ai guidé les ambulances. Mon nom aidera les familles, mais on écoute. »')
    q.next = g.time + 4.8
  } else {
    q.choice = target.code === 'R' ? 'relay' : 'seal'
    q.next = null
    q.at = g.time
    if (q.choice === 'relay') g.noise = { x: target.x, z: target.z, until: g.time + 6 }
    say(target.reply)
  }
  return true
}

export function pilotRadio(g) {
  const q = g.pilot
  if (!q || q.choice || !q.next || g.time < q.next) return
  q.next = null
  g.events.push({
    type: 'radio',
    text:
      (g.metro.power ? '' : 'Poste ϟ puis ') +
      'Joliette-Basse · R diffuser son nom ou S le protéger. Revenez en vie.',
  })
}

// The last archived testimony remains in force after the one-time
// flight parcel has been claimed. Ignore malformed legacy entries.
function testimonies(base) {
  return Array.isArray(base?.pilotLog)
    ? base.pilotLog.filter((id) => typeof id === 'string' && Object.hasOwn(endings, id))
    : []
}

export function lastTestimony(base) {
  return base.pilotReady ? testimonies(base).at(-1) : undefined
}

export function pilotJournal(base) {
  if (!base.pilotReady) return ''
  const aid = lastTestimony(base)
  return (
    '<article class="recording"><small>M2  /  LIGNE 07</small><h3>Le deuxième pilote</h3>' +
    '<p>En Survie classique solo, descendez au Fort et lisez la bande P sur le meuble à 7,5 m à l’est de l’ascenseur. Réarmez le poste central. Au fond de Joliette-Basse, R relaie le nom de Samia et attire les infectés. S protège son identité. Évacuez. Une nouvelle sortie permet de conserver l’autre témoignage.</p>' +
    (base.nextPilot === 'relay'
      ? '<p>Prochain vol en Survie classique · Samia a laissé une fréquence ouverte.</p>'
      : base.nextPilot === 'seal'
        ? '<p>Prochain vol en Survie classique · Un pli scellé vous attend chez Lina.</p>'
        : '') +
    (aid
      ? '<h4>Guerre de factions · Poste central</h4><p>Restez deux secondes à pied dans les six mètres du relais. ' +
        (aid === 'relay'
          ? 'Samia attire les infectés dans une rue voisine. Si votre leurre émet encore, restez au poste jusqu’à son arrêt.'
          : 'Lina rend jusqu’à 25 points de vie à chaque Remnant blessé à moins de huit mètres du poste, vous compris.') +
        ' Un seul appui par bataille, indépendant du prochain envoi en avion.</p>'
      : '') +
    testimonies(base)
      .map(
        (id) =>
          '<h4>' +
          endings[id].title +
          '</h4><p>' +
          endings[id].reply +
          '</p><p>' +
          endings[id].report +
          '</p>',
      )
      .join('') +
    '</article>'
  )
}

// Vol 07, écoute de la montée puis réponse à la sortie.
// Independent from the new case on the ground, which can select the other ending.
export function pilotFlight(g) {
  const q = g.pilotFlight
  if (!q || q.delivered) return
  const samia = q.choice === 'relay'
  if (g.phase === 'plane' && g.phaseTime > 0.18 && !q.stage) {
    q.stage = 1
    g.events.push({
      type: 'radio',
      text: samia
        ? 'Samia · « Ici 07. Ma sœur a reconnu ma voix au Fort. Elle est vivante ! »'
        : 'Lina · « Son nom reste secret. Un pli scellé t’attend à bord. »',
    })
  }
  if (g.phase === 'drop' && q.stage < 2) {
    q.stage = 2
    q.response = samia
      ? 'Samia · « Visuel sur toi. Au sol, ouvre la poche rouge du harnais. »'
      : 'Lina · « Pas de balise. Deux antidotes dans la poche étanche. »'
    g.events.push({ type: 'radio', text: q.response })
  }
}

export function pilotLanding(g, magazine) {
  const q = g.pilotFlight
  if (!q || q.delivered || g.phase !== 'ground' || g.squad) return
  q.delivered = true
  const samia = q.choice === 'relay'
  if (samia) g.player.reserve += magazine
  else g.player.trauma.doses += 2
  if (g.flightReport) g.flightReport.pilot = q.choice
  g.events.push({
    type: 'message',
    text: samia ? 'Vol 07 · Samia · +' + magazine + ' munitions' : 'Vol 07 · Lina · +2 antidotes',
  })
}
