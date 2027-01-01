import { activeCases, records } from './aster-record.mjs'
import { clear, distance, move, navigator, street, walkingSpace } from './sim-space.mjs'
import { exits } from './world-layout.mjs'
import { spawnPack } from './sim-actors.mjs'
import { soloClinic, rideWithPatient } from './aster-ambulance.mjs'

// Les régions distantes sont jointes par radio. Toutes les escortes ont lieu à Massilia.
export const channels = [
  [
    'Last Horizon',
    'Paris',
    'La voix de Jules',
    'Jules',
    -18,
    -5,
    0,
    'Le pilote connaît la fréquence des secours. Ramenez-le au Quai Nord.',
    'À Paris, ils ont noté deux décollages à trois minutes d’intervalle. Nous n’avions pourtant qu’une seule piste.',
  ],
  [
    'Les Remnants',
    'Alpes',
    'La chambre froide',
    'Noor',
    -54,
    91,
    2,
    'Une infirmière du service de nuit attend à Saint-Roch. Gagnez la place du Fort.',
    'La dernière caisse de l’hôpital contenait des bracelets marqués à nos noms. La date était celle de demain.',
  ],
  [
    'Continuity',
    'New York',
    'Un ordre oral',
    'Rose',
    42,
    90,
    1,
    'L’officière de permanence veut témoigner. Escortez-la du commissariat à la Digue Est.',
    'Le gouvernement a ordonné le silence à 05 h 38. La boîte noire émet depuis 05 h 42. Quatre minutes nous séparent de la vérité.',
  ],
  [
    'Black Meridian',
    'Las Vegas',
    'Les hommes du quai',
    'Ilan',
    12,
    -31,
    3,
    'Un vigile a déserté le quai. Convoyez-le jusqu’à l’embarcadère avant la relève.',
    'Notre contrat parlait de protéger le fret. Les bracelets se sont mis à sonner chaque fois que nous approchions du cargo.',
  ],
  [
    'Genesis',
    'Exclusion',
    'Unité treize',
    'June',
    -87,
    11,
    2,
    'Une chercheuse attend à la billetterie du Fort. Amenez-la sur la place.',
    'Le premier cri enregistré n’est pas celui d’un passager. Il vient du système de haut-parleurs de la cabine.',
  ],
  [
    'Hollow',
    'Tokyo',
    'La chambre d’écho',
    'Tao',
    95,
    -24,
    1,
    'Retrouvez le technicien du marché et rejoignez la Digue Est. Son émetteur attire une horde.',
    'Nous pensions entendre une prière. C’était une boucle de huit secondes. Les infectés tournaient la tête au même instant.',
  ],
  [
    'Free Runners',
    'Paradise Lost',
    'Dernier courrier',
    'Ana',
    -32,
    -60,
    3,
    'Une coursière traverse le fret ouest. Conduisez-la à l’embarcadère avec son pli.',
    'Les sept enregistrements ont le même bruit de fond. Quelqu’un utilise notre propre réseau pour guider les hordes. Coupez le huitième canal.',
  ],
].map(([faction, region, title, name, x, z, exit, brief, report], index) => ({
  index,
  faction,
  region,
  title,
  name,
  x,
  z,
  exit,
  brief,
  report,
}))

export function openChannel(g, index) {
  const channel = channels[index] ?? channels[0]
  const where = street(channel.x, channel.z, walkingSpace(g))
  const ally = {
    id: 951 + channel.index,
    kind: 'player',
    ...where,
    hp: 100,
    y: 0,
    yaw: 0,
    speed: 0,
    radius: 0.31,
  }
  g.sos = { index: channel.index, ally, phase: 'search', time: 0, nextHit: 0 }
  g.events.push({ type: 'radio', text: channel.name + ' · ' + channel.faction + ' · SOS sur la carte' })
}
const ward = { x: -54, z: 91, name: 'Saint-Roch' }
const subject = (s) => (s.transfer ? s.transfer.name : channels[s.index].name)
// Les deux premiers bracelets sortis d’Aster sont repris à l’atterrissage. La mission
// reste facultative et ne change pas les conditions de victoire de la partie.
export function hospitalTransfer(g) {
  const patients = records([g.flightReport?.transfer, g.flightReport?.secondTransfer])
  const team = g.mode === 'coop' && !g.assault && g.operation === 'port'
  if (!patients.length || (!team && !['classic', 'signal', 'horde'].includes(g.mode)) || g.sos) return
  for (const [i, transfer] of patients.entries()) {
    const { id, name } = transfer
    const where = street(g.player.x + (i ? 4 : -4), g.player.z + 6, walkingSpace(g))
    const s = {
      transfer,
      ally: { id, kind: 'passenger', ...where, hp: 65, y: 0, yaw: 0, speed: 0, radius: 0.31 },
      phase: 'search',
      time: 0,
      nextHit: 0,
    }
    if (team) {
      s.team = true
      Object.assign(s.ally, { slot: -1 - i, vy: 0, down: 1, seated: 1, car: null })
    }
    if (i) g.sos.second = s
    else g.sos = s
    note(g, 'Aster 07 · ' + name + ' au repère SOS · ' + transfer.injury)
  }
}

function nearby(g) {
  return activeCases(g).sort((a, b) => distance(a.ally, g.player) - distance(b.ally, g.player))
}
export function rescuePoint(g, s = activeCases(g)[0]) {
  if (!s || g.phase !== 'ground' || s.phase === 'saved') return
  return s.phase === 'search' || s.ally.hp <= 0 ? s.ally : s.transfer ? ward : exits[channels[s.index].exit]
}
export function rescueGoal(g) {
  const pending = nearby(g)
  const s = pending.find((c) => c.team && c.ally.slot === g.player.carrySlot) ?? pending[0],
    dest = rescuePoint(g, s)
  if (!dest) return ''
  const name = subject(s)
  const meters = Math.ceil(distance(g.player, dest)) + ' m'
  if (s.team || s.ally.car != null) {
    if (s.time > 0) return 'Saint-Roch · ' + name + ' · ' + Math.ceil(5 - s.time) + ' s'
    const a = s.ally
    if (a.car != null)
      return distance(g.player, dest) <= 16
        ? 'Arrêt · Décharger ' + name + ' à l’arrière de l’ambulance'
        : name + ' à bord · Saint-Roch · ' + meters
    if (a.carryPose) return name + ' · Saint-Roch · ' + meters
    return 'SOS · Porter ' + name + ' · ' + Math.ceil(distance(a, g.player)) + ' m'
  }
  if (s.phase === 'search') return 'SOS · Retrouvez ' + name + ' · ' + meters
  if (!s.ally.hp) return 'Relevez ' + name + ' · ' + meters
  if (s.transfer && s.time > 0) return 'Admission · ' + name + ' · ' + Math.ceil(5 - s.time) + ' s'
  if (s.time > 0) return 'Défendez ' + name + ' · ' + Math.ceil(5 - s.time) + ' s'
  if (distance(s.ally, g.player) > 12)
    return name + ' derrière vous · ' + Math.ceil(distance(s.ally, g.player)) + ' m'
  return name + ' · ' + s.ally.hp + ' PV · ' + dest.name + ' · ' + meters
}
const note = (g, text) => g.events.push({ type: 'radio', text })
export function helpContact(g, input) {
  if (g.sos?.team) return false
  const pending = nearby(g)
  if (!g.vehicle && pending.some((s) => s.transfer && soloClinic(g, input, s))) return true
  return pending.some((s) => helpOne(g, input, s))
}
function helpOne(g, input, s) {
  if (
    !s ||
    s.phase === 'saved' ||
    g.vehicle ||
    distance(g.player, s.ally) > 2.45 ||
    !clear(g.player, s.ally, 1.5, 1, 0, g)
  )
    return false
  const a = s.ally,
    name = subject(s)
  if (s.phase === 'search') {
    if (!input.use) g.prompt = { action: 'use', text: 'Escorter ' + name }
    else {
      s.phase = 'escort'
      note(g, name + ' vous suit · Rejoignez ' + rescuePoint(g, s).name)
      s.nav = navigator(g)
      spawnPack(g, 3 + (s.index ?? 0), a, 15)
      g.noise = { x: a.x, z: a.z, until: g.time + 6 }
      if (s.index === 5) g.events.push({ type: 'scream', x: a.x, z: a.z })
    }
    return true
  }
  if (a.hp > 0) return false
  if (!input.use) g.prompt = { action: 'use', text: 'Relever ' + name }
  else {
    a.hp = 55
    a.down = 0
    a.dead = 0
    s.nextHit = g.time + 3
    note(g, 'Debout · Couvrez le repli')
  }
  return true
}
export function followContact(g, dt) {
  for (const s of activeCases(g)) followOne(g, dt, s)
}
function followOne(g, dt, s) {
  const a = s.ally,
    p = g.player
  const range = distance(a, p)
  a.speed = 0
  if (a.aboard || rideWithPatient(g, a)) return
  if (s.phase === 'search') {
    a.yaw = Math.atan2(a.x - p.x, a.z - p.z)
    return
  }
  if (!a.hp) return
  if (range > 1.66) {
    const side = s === g.sos.second ? 1 : -1
    const target =
      g.sos.second && range < 7
        ? { x: p.x + Math.cos(p.yaw) * side * 0.85, z: p.z - Math.sin(p.yaw) * side * 0.85 }
        : p
    const to = s.nav(a, target, g.time)
    if (to) {
      a.yaw = Math.atan2(a.x - to.x, a.z - to.z)
      a.speed = Math.min(range > 7 ? 6.8 : 4.75, distance(a, to) / dt)
      move(a, -Math.sin(a.yaw) * dt * a.speed, -Math.cos(a.yaw) * dt * a.speed, false, walkingSpace(g))
    }
  }
  if (
    g.time >= s.nextHit &&
    g.actors.some((e) => e.hp && !e.sleep && distance(e, a) < 1.42 && clear(e, a, 1.2, 1, 0, g))
  ) {
    s.nextHit = g.time + 1.1
    a.hp = Math.max(0, a.hp - 20)
    a.hit = 0.25
    if (!a.hp) {
      a.down = 1
      a.dead = 0.92
      s.time = 0
      note(g, subject(s) + ' à terre · Revenez lui prêter main-forte')
      return
    }
  }
  a.hit = Math.max(0, (a.hit || 0) - dt)
  const end = rescuePoint(g, s)
  if (
    distance(p, end) > 5 ||
    distance(a, end) > 5 ||
    g.vehicle ||
    (s.transfer && (!clear(a, end, 1, 1, 0, g) || !clear(p, end, 1, 1, 0, g)))
  ) {
    s.time = 0
    return
  }
  if (!s.time) {
    note(g, 'Contact radio · Couvrez le départ')
    g.noise = { x: end.x, z: end.z, until: g.time + 6 }
    spawnPack(g, 5, end, 14)
  }
  s.time += dt
  if (s.time >= 5 - 1e-7) {
    s.phase = 'saved'
    if (s.transfer) {
      g.player.loot += 95
      g.player.medkits++
      return note(g, 'Saint-Roch · ' + subject(s) + ' admis aux urgences · +95 CR et 1 soin')
    }
    note(g, 'Contact évacué · Rapport à sécuriser par votre extraction')
  }
}
export function channelPanel(p, button) {
  return (
    '<p>Retrouvez le contact au repère SOS. Escortez-le à pied et protégez sa zone pendant cinq secondes. Évacuez ensuite pour conserver sa transmission.</p>' +
    channels
      .map(
        (
          c,
        ) => `<article class="recording"><small>${c.faction} · ${c.region} ${p.intel.includes(c.index) ? ' / REÇU' : ''}</small><h3>${c.title}</h3>
    <p>${c.brief}</p>${p.intel.includes(c.index) ? '<blockquote>« ' + c.report + ' »</blockquote>' : ''}
    ${button('channel-' + c.index, c.index === p.channel && p.mode === 'rescue' ? 'Opération sélectionnée' : 'Choisir ce sauvetage', c.index === p.channel ? 'primary' : 'secondary')}</article>`,
      )
      .join('') +
    button('base', 'Retour au refuge')
  )
}
