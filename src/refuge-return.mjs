import { add } from './scavenger-inventory.mjs'

// The bits follow the two seats in dispatch-crew. These unlock personal
// favours in the local shelter, never equipment supplied by a squad host.
const crew = [
  {
    bit: 1,
    name: 'Inès',
    side: -1,
    item: 'Bidon de secours',
    offer: 'Réserver un plein de secours',
    detail:
      'Au volant, immobilisez le véhicule et utilisez la commande de carburant. Le bidon fournit jusqu’à 60 unités avant de puiser dans les pièces ou la réserve du garage.',
  },
  {
    bit: 2,
    name: 'Malik',
    side: 1,
    item: 'Eau potable',
    offer: 'Réserver deux gourdes',
    detail:
      'Gardez 2 kg disponibles dans le sac. Buvez pendant la sortie ou partagez une gourde avec une personne effrayée près du convoi.',
  },
]
export function returnBoard(w) {
  if (!w) return ''
  const route = w.route === 'N' ? 'Bassin Nord' : w.route === 'S' ? 'Arnavaux' : 'Dernier appel'
  const state = (bit) =>
    !(w.rescued & bit)
      ? 'Hors du manifeste'
      : w.spent & bit
        ? 'Remis au départ'
        : w.prepared & bit
          ? 'Réservé'
          : 'À rencontrer'
  const row = crew
    .map(
      ({ bit, name, item }) =>
        '<p>' + name + ' · ' + state(bit) + (w.rescued & bit ? ' · ' + item : '') + '</p>',
    )
    .join('')
  return (
    '<article class="recording"><small>SEC-13  /  ' +
    route +
    '</small>' +
    row +
    (w.rescued
      ? '<p>Dans le refuge, rejoignez les caisses devant les casiers. Les réservations sont utilisables au prochain départ en Survie classique.</p>'
      : '<p>Personne n’a rejoint le refuge. Au prochain appel, gardez de l’eau pour rassurer les occupants.</p>') +
    '</article>'
  )
}

export function inviteCrew(g) {
  const w = g.returnLog
  if (!w?.rescued || g.net || g.prep || g.drill || g.watch) return
  for (const [i, c] of crew.entries()) {
    if (!(w.rescued & c.bit)) continue
    const s = c.side
    // Same identity, body and arm dressing as on the truck. Keep both
    // clear of the firing lanes, door, training station and fixed staff.
    g.actors.push({
      returned13: c.bit,
      id: -9701 - i,
      kind: 'passenger',
      name: c.name,
      known: true,
      scars: Number(!!(w.injured & c.bit)),
      hp: 100,
      speed: 0,
      x: s * 3.31,
      y: 0,
      z: 3.29,
      yaw: -s * 1.14,
      gesture13: { handhold: { x: s * 3.88, y: i ? 1.27 : 1.42, z: i ? 2.99 : 3.34 }, grabbing: 0 },
    })
  }
}

export function meetCrew(g, input, dt) {
  if (!g.returnLog?.rescued) return false
  let nearest,
    distance = 1.86
  const p = g.player
  for (const a of g.actors) {
    if (!a.returned13) continue
    const x = a.x - p.x,
      z = a.z - p.z,
      d = Math.hypot(x, z)
    const facing = -x * Math.sin(p.yaw) - z * Math.cos(p.yaw) > d * 0.57
    const ready = !!((g.returnLog.prepared | g.returnLog.spent) & a.returned13)
    const tending = !ready && (g.time + (a.returned13 === 1 ? 0 : 3)) % 7
    const reach = tending ? Math.max(0, Math.min(1, (tending - 0.8) * 1.8, (3 - tending) * 2)) : 0
    const greeting = d < 2.1 && facing
    const yaw = greeting ? Math.atan2(x, z) : -Math.sign(a.x) * 1.14
    const angle = Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw))
    a.yaw += Math.max(-3.2 * dt, Math.min(3.2 * dt, angle))
    const pose = a.gesture13
    pose.grabbing += ((greeting ? 0 : reach) - pose.grabbing) * (1 - Math.exp(-dt * 12))
    if (facing && d < distance) {
      nearest = a
      distance = d
    }
  }
  if (!nearest) return false
  g.prompt = { action: 'use', text: 'SEC-13 · Parler à ' + nearest.name }
  if (input.use) {
    g.speaker = nearest
    g.events.push({ type: 'station', page: 'dialogue' })
  }
  return true
}

export function returnDialogue(g, button) {
  const w = g.returnLog,
    bit = g.speaker.returned13,
    c = crew.find((x) => x.bit === bit)
  const together = w.rescued === 3
  const street = w.route === 'N' ? 'au bassin nord' : 'aux Arnavaux'
  const line =
    bit === 1
      ? (together
          ? 'Malik a repris son poste près des réserves. '
          : 'Je cherche encore Malik sur les listes. ') +
        'J’ai ramené le camion depuis le point de rendez-vous ' +
        street +
        '. Je garde le moteur en état.'
      : (together
          ? 'Inès a pu reprendre le volant. '
          : 'On a gardé le siège d’Inès vide jusqu’à la fermeture des portes. ') +
        'J’ai remis le filtre en marche. Ces gourdes éviteront à quelqu’un de courir jusqu’au camion.'
  const status =
    w.spent & bit
      ? 'Déjà remis au départ.'
      : w.prepared & bit
        ? 'Réservé pour la prochaine sortie en Survie classique.'
        : 'Prochaine sortie en Survie classique.'
  return (
    '<h3>SEC-13 · ' +
    c.name +
    '</h3><blockquote>« ' +
    line +
    ' »</blockquote><p>' +
    c.detail +
    '</p><p>' +
    status +
    '</p>' +
    ((w.spent | w.prepared) & bit ? '' : button('parcel-' + bit, c.offer, 'primary')) +
    button('resume', 'Continuer la visite')
  )
}
export function reserveParcel(g, bit) {
  const w = g?.returnLog,
    a = g?.speaker
  if (
    !w ||
    g.phase !== 'refuge' ||
    g.net ||
    g.watch ||
    g.prep ||
    g.drill ||
    !g.actors.includes(a) ||
    (bit !== 1 && bit !== 2) ||
    a?.returned13 !== bit ||
    !(w.rescued & bit) ||
    (w.prepared | w.spent) & bit ||
    Math.hypot(a.x - g.player.x, a.z - g.player.z) > 1.86
  )
    return false
  w.prepared |= bit
  return true
}

export function issueParcels(g) {
  if (g.mode !== 'classic' || !g.witness?.prepared || g.parcels13 != null) return
  const issued = g.witness.prepared & g.witness.rescued & ~g.witness.spent
  g.parcels13 = 0
  if (issued & 1) {
    g.spare13 = true
    g.parcels13 |= 1
  }
  if (issued & 2) {
    if (add(g.raid.bag, 'water', 2)) g.parcels13 |= 2
    else g.events.push({ type: 'message', text: 'Sac plein · Malik conserve les deux gourdes au refuge' })
  }
}
// Called only when the game and any stash withdrawal have both started.
export function commitParcels(p, g) {
  if (!p.witness || g.mode !== 'classic' || !g.parcels13) return
  const accepted = g.parcels13 & p.witness.prepared & p.witness.rescued
  p.witness.spent |= accepted
  p.witness.prepared &= ~accepted
}
