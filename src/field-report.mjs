import { localTasks } from './work-orders.mjs'
import { approach, canSail, crewOrder, pilot } from './crossing.mjs'
import { stations as yards, switchable, circuit, infirmary, treatedAt } from './outer-port.mjs'
import { wardChoices } from './tokyo-ward.mjs'
import { metroStops } from './metro-layout.mjs'
import { trainPosts } from './tokyo-journey.mjs'
import { landings, uplinks } from './heights-layout.mjs'
import { treatmentAction, treatmentLabel } from './treatment.mjs'
import { tokyoGoal } from './tokyo.mjs'
import { manhattanGoal } from './manhattan.mjs'
import { ownMark } from './earth-control.mjs'
import { earthGoal } from './earth.mjs'
import { alternate13,battery,cabinet,lineGoal,site13 } from './dispatch-layout.mjs'
import { routeGoal } from './evac-routes.mjs'
import { rescueGoal } from './channels.mjs'
import { parisGoal } from './paris.mjs'
import { alpineGoal } from './alps.mjs'
import { heightsGoal } from './heights.mjs'
import { flightStatus } from './flight.mjs'
import { atCustoms } from './operations.mjs'
import { bunkerGoal, bunkerTarget } from './bunker.mjs'
import { warningText } from './bunker-structure.mjs'
import { metroGoal } from './metro.mjs'
import { bunker, canExtract, signalMode, objective, sendTime } from './mission.mjs'
import { exits } from './world-layout.mjs'
import { ferryGoal } from './team-ferry.mjs'
import { PLANE_TIME, EXTRACTION_TIME } from './simulation.mjs'
import { distance } from './sim-space.mjs'
export function orders(g, target) {
  const p = g.player,
    m = g.mission
  let goal
  if (g.crossing) goal = crewOrder(g.crossing, p.slot)
  else if (g.muster?.length) goal = 'Ponton V · ' + g.muster.length + ' en attente · Rejoignez le coffret'
  else if (g.vehicle?.clinic?.patient != null) {
    const c = g.vehicle.clinic
    goal = 'Réanimation J' + (c.patient + 1) + ' · ' + Math.floor(c.progress * 100) + ' %'
  } else if (g.phase === 'heights') goal = heightsGoal(g)
  else if ((g.phase === 'bunker' || g.phase === 'alps') && p.down)
    goal = 'À terre · ' + Math.ceil(p.down) + ' s pour vous relever'
  else if (g.manhattan) goal = manhattanGoal(g)
  else if (g.tokyo) goal = tokyoGoal(g)
  else if (g.phase === 'earth') goal = earthGoal(g)
  else if (g.phase === 'paris') goal = parisGoal(g)
  else if (g.phase === 'alps') goal = alpineGoal(g)
  else if (g.phase === 'bunker') goal = bunkerGoal(g)
  else if (g.phase === 'metro') goal = metroGoal(g)
  else if (g.phase === 'drop') goal = 'Parachute  ·  ' + Math.ceil(p.y) + ' m'
  else if (g.extraction && g.mates && [p, ...g.mates].some((a) => a.vehicleId != null))
    goal = 'Descendez pour évacuer'
  else if (g.duel?.ferry) goal = ferryGoal(g)
  else if (g.duel) {
    const d = g.duel
    goal = p.down
      ? 'Retour dans ' + Math.ceil(p.down) + ' s · Réanimation possible'
      : d.team +
        ' · ' +
        Math.floor(d.blue) +
        ' / ' +
        Math.floor(d.red) +
        ' · ' +
        d.status +
        ' à ' +
        Math.ceil(distance(p, d.position)) +
        ' m · ' +
        (d.remaining ? Math.ceil(d.remaining) + ' s' : 'Prolongation')
  } else if (p.down) goal = 'À terre · ' + Math.ceil(p.down) + ' s pour vous relever'
  else if (
    g.extraction &&
    g.mates &&
    [p, ...g.mates].some((a) => (a.down && !a.carryPose) || distance(a, g.extraction.exit) > 5)
  )
    goal = 'Regroupez toute l’escouade'
  else if (g.extraction)
    goal = `${g.extraction.exit.kind === 'boat' ? 'Bateau en approche' : g.extraction.exit.kind === 'bunker' ? 'Ouverture du sas' : 'Tenez la zone'}  ·  ${Math.ceil((1 - g.extraction.progress) * EXTRACTION_TIME)} s`
  else if (g.war)
    goal =
      'Relais ' +
      g.war.status +
      ' · ' +
      Math.ceil(distance(p, g.war.position)) +
      ' m · ' +
      Math.floor(g.war.blue) +
      ' / ' +
      Math.floor(g.war.red) +
      ' s' +
      (g.war.support ? ' · ' + g.war.support : '')
  else if (g.sos && rescueGoal(g)) goal = rescueGoal(g)
  else if (g.mode === 'endless')
    goal = g.wave < 4 ? 'Survivez jusqu’à la vague 4' : 'Évacuez ou tentez la vague suivante'
  else if (m.transmitting) goal = 'Défendez le relais · ' + Math.ceil((1 - m.progress) * sendTime) + ' s'
  else if (g.siege?.remaining > 0) goal = 'Résistez · ' + Math.ceil(g.siege.remaining) + ' s'
  else if ((signalMode(g) || m.recovered) && target)
    goal =
      (target === bunker
        ? 'S · Descendez aux douanes'
        : m.recovered
          ? 'Rejoignez le relais'
          : 'Trouvez l’épave') +
      ' · ' +
      Math.round(distance(p, target)) +
      ' m'
  else if (g.mode === 'horde' && p.infectedKills < g.quota)
    goal = `Infectés abattus   ${p.infectedKills} / ${g.quota}`
  else if (g.mode === 'royale') goal = 'Restez le dernier en vie'
  else if (m.transmitted) goal = 'Évacuez par le sas ou une balise'
  else goal = 'Rejoignez une balise'
  if (!g.duel && !g.sos?.team && !p.down && g.vehicle?.clinic?.patient == null) goal = routeGoal(g) ?? goal
  if (p.parkour?.terrace && !p.down)
    goal = p.parkour.busy
      ? 'Rappel  ·  ' + Math.ceil(p.y) + ' m'
      : 'T' + p.parkour.terrace + '  ·  Avancez entre les repères orange'
  return goal
}

import { tokyoTarget, panels } from './tokyo.mjs'
import { manhattanTarget } from './manhattan.mjs'
import { targetEarth } from './earth.mjs'
import { alpineTarget } from './alps.mjs'
import { parisTarget } from './paris.mjs'
import { pilotTarget } from './pilot.mjs'
import { rescuePoint } from './channels.mjs'
import { conditionText } from './survival.mjs'
import { floodAt } from './hazards.mjs'
import { initialBindings } from './profile.mjs'
import { stations, doorway } from './flight-layout.mjs'
import { tuned } from './armory.mjs'
import { weight } from './scavenger-inventory.mjs'

export function fieldDisplay(g, s) {
  return s.diegetic && !g.railFilm && !g.warming && !g.turned && !g.intro && !g.ferryFilm
}
export function pressed(s, key) {
  const code = s.keys?.[key] ?? initialBindings[key] ?? initialBindings.use
  return { Space: 'ESPACE', ShiftLeft: 'MAJ', ShiftRight: 'MAJ' }[code] ?? code.replace(/^(Key|Digit)/, '')
}
function primary(g) {
  const p = g.player
  if (g.phase === 'plane') {
    const f = g.flight
    if (!f) return { x: 0, z: -5 }
    return doorway(f, Math.abs(p.z - stations[0]) < (f.opened ? Math.abs(p.z - stations[1]) : 1.18) ? 0 : 1)
  }
  if (g.phase === 'refuge' || g.phase === 'drop') return null
  if (g.extraction) return g.extraction.exit
  if (g.crossing) return approach(g.crossing)
  if (g.muster?.length) return pilot
  if (g.manhattan) return manhattanTarget(g)
  if (g.tokyo) return tokyoTarget(g)
  if (g.earth) return targetEarth(g)
  if (g.paris) return parisTarget(g)
  if (g.alps) return alpineTarget(g)
  if (g.vault) return bunkerTarget(g)
  if (g.phase === 'heights' && canExtract(g))
    return [...(g.heights.radio ? landings : uplinks)].sort((a, b) => distance(a, p) - distance(b, p))[0]
  if (g.phase === 'metro')
    return (
      pilotTarget(g) ??
      (!g.squad && !g.metro?.aboard
        ? [...metroStops].sort((a, b) => distance(a.lift, p) - distance(b.lift, p))[0].lift
        : null)
    )
  if (g.phase !== 'ground') return null
  if (g.duel?.ferry) return exits[3]
  if (g.duel || g.war) return (g.duel ?? g.war).position
  if (rescuePoint(g)) return rescuePoint(g)
  if (site13(g) && lineGoal(g)) return lineGoal(g)
  if (atCustoms(g) && g.mission.transmitted) return bunker
  if (signalMode(g) || (g.mission.recovered && !g.mission.transmitted)) return objective(g)
  return exits.filter((e) => canExtract(g, e)).sort((a, b) => distance(a, p) - distance(b, p))[0]
}
// Only published routes and one's own unit can be tuned in. No loot radar,
// enemy overlay or direction finder in hardcore.
export function frequencies(g) {
  const list = [{ id: 'auto', point: primary(g) }]
  if (g.mode === 'hardcore') return [{ id: 'auto' }]
  if (g.phase === 'plane' || g.phase === 'drop' || g.phase === 'refuge' || g.extraction) return list
  if (g.phase === 'metro' && !g.squad && !g.metro?.aboard)
    for (const [i, stop] of metroStops.entries())
      list.push({ id: 'lift' + i, point: stop.lift, name: 'Asc. ' + stop.name })
  if (g.tokyo?.journey?.stage === 'choice')
    for (const id of ['R', 'S'])
      list.push({ id, point: trainPosts[id], name: id + ' · ' + trainPosts[id].name })
  if (g.tokyo?.ward)
    for (const point of wardChoices(g))
      list.push({ id: 'ward' + point.code, point, name: point.code + ' · ' + point.name })
  const mark = ownMark(g)
  if (mark) list.push({ id: 'G', point: mark, name: 'GPS · Ma balise' })
  if (g.earth?.bike && !g.earth.bike.mounted)
    list.push({ id: 'V', point: g.earth.bike, name: 'V · Vélo garé' })
  if (g.phase === 'ground' && !g.duel && !g.war)
    for (const [i, point] of exits.entries())
      if (canExtract(g, point)) list.push({ id: 'ex' + i, point, name: point.name })
  const radio13=lineGoal(g)
  if(radio13)list.push({id:'13',point:radio13,name:'13 · '+radio13.name})
  if(alternate13(g))for(const point of [cabinet,battery])list.push({id:point.name,point,name:point.name})
  if (canSail(g)) list.push({ id: 'vedette', point: pilot, name: pilot.name })
  if (switchable(g)) {
    for(const t of localTasks(g))list.push({id:'job'+t.mark,point:t.point,name:t.point.name})
    for (const point of yards) {
      if (!g.mission?.feeds?.includes(point.mark))
        list.push({ id: 'poste' + point.mark, point, name: point.mark + ' · ' + point.name })
      else if (circuit(g, point.mark) === 'clinic' && !treatedAt(g, point))
        list.push({ id: 'clinique' + point.mark, point: infirmary(point), name: 'Soins ' + point.mark })
    }
  }
  if (g.tokyo?.radio && !g.tokyo.power && !g.tokyo.work)
    for (const code of ['G', g.tokyo.fuse ? 'B' : 'F'])
      list.push({ id: code, point: panels[code], name: code + ' · ' + panels[code].name })
  if (g.manhattan?.room === 'street')
    for (const point of g.earth.posts)
      if (point.site) list.push({ id: 'secours' + point.code, point, name: point.code + ' · ' + point.name })
  if (g.earth && !g.manhattan && !g.earth.trail?.started)
    for (const point of g.earth.posts.slice(0, 3))
      if (!g.earth.recovered.includes(point.code))
        list.push({ id: 'post' + point.code, point, name: 'Poste ' + point.code })
  for (const a of g.mates ?? [])
    if (
      a !== g.player &&
      a.slot != null &&
      !a.left &&
      !a.disconnected &&
      (!g.duel || a.side == null || a.side === g.player.side)
    )
      list.push({
        id: 'mate' + a.slot,
        point: a,
        name: 'J' + (a.slot + 1) + (a.down ? ' · À terre' : ' · Équipier'),
      })
  return list
}
export function bearing(p, point) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return null
  const a = p.yaw + Math.atan2(point.x - p.x, p.z - point.z)
  return { angle: Math.atan2(Math.sin(a), Math.cos(a)), metres: Math.ceil(distance(p, point)) }
}
function flightOrders(g, key) {
  const d = g.player.descent
  if (!d) return 'Parachute · ' + Math.ceil(g.player.y) + ' m'
  if (d.landed) return 'Au sol · Attendez votre équipe'
  if (d.pending) return 'Ouverture armée'
  if (d.stage === 'fall') return key('jump') + 'Ouvrir le parachute'
  if (d.stage === 'opening') return 'Déploiement · ' + Math.round(100 * d.open) + ' %'
  if (d.stage === 'flare') return 'Arrondi · Contact imminent'
  return d.automatic ? 'Voile de secours' : 'Ouverture manuelle'
}
export function rampOrders(g) {
  return g.cockpit && !g.cockpit.channel && g.player.z >= 4.8
    ? g.player.z > 7.5
      ? 'Radio du cockpit'
      : 'Radio derrière · Rampe devant'
    : 'Rejoignez la rampe'
}
function objectiveText(g, point, key) {
  if (g.phase === 'plane') return g.flight ? flightStatus(g) : rampOrders(g)
  if (g.phase === 'drop') return flightOrders(g, key)
  if (g.phase === 'refuge')
    return g.gathering
      ? 'REFUGE  /  ' + g.gathering.ready + ' sur ' + g.gathering.count + ' prêts'
      : g.watch
        ? 'REFUGE  //  VEILLE DE NUIT'
        : 'REFUGE  //  STAND DE TIR'
  return orders(g, point)
}
function alerts(g) {
  const p = g.player,
    t = p.trauma
  if (p.assist || p.treatment) return treatmentLabel(p)
  if (t?.digit && !t.bleed) return 'Index ' + (t.digit < 0 ? 'gauche' : 'droit') + ' luxé'
  if (t?.arm && t.leftArm && t.rightArm) return 'Deux bras touchés' + (t.bleed ? ' · Hémorragie' : '')
  if (t?.arm && t.armSide)
    return (t.armSide < 0 ? 'Bras gauche' : 'Bras droit') + (t.bleed ? ' · Hémorragie' : ' · Touché')
  if (t?.bleed || t?.fracture || t?.arm)
    return t.bleed ? 'Hémorragie' : t.fracture ? 'Fracture' : 'Bras touché'
  if (t?.relief) return 'Antalgique ' + Math.ceil(t.relief) + ' s'
  if (t?.immune) return 'Immunité ' + Math.ceil(t.immune) + ' s'
  if (p.infection) return 'NEX-13   ' + Math.ceil(p.infection) + ' %'
  if (g.phase === 'ground' && floodAt(g, p.x, p.z) > 0.1) return 'Zone inondée'
  if (g.vehicle) {
    const v = g.vehicle
    return (
      [
        ['Moteur', v.engine],
        ['Pneus', v.tires],
        ['Réservoir', v.tank],
      ]
        .filter(([, n]) => n < 99)
        .map(([label, n]) => label + ' ' + Math.round(n) + ' %')
        .join(' · ') ||
      (v.clinic ? 'Ambulance · ' + v.clinic.kits + ' soins' : 'Coque ' + Math.ceil(v.hp) + ' %')
    )
  }
  if (g.paris?.receiver)
    return (
      'O  06:14  ' +
      (g.paris.west ? '✓' : '–') +
      '    E  06:17  ' +
      (g.paris.east ? '✓' : '–') +
      (g.paris.secure ? '    L  ✓' : '')
    )
  if (g.alps) return 'Chaleur ' + Math.ceil(g.alps.heat) + ' %'
  return conditionText(p, g)
}
export function readField(g, s, channel = 'auto', mobile = false) {
  const key = (k) =>
    mobile
      ? ({
          jump: 'SAUT · ',
          use: 'MAIN · ',
          heal: 'SOIN · ',
          aid: 'AIDE · ',
          reload: 'RECH. · ',
          inspect: 'RADIO · ',
          carry: 'SAC · ',
        }[k] ?? '')
      : '[' + pressed(s, k) + '] '
  const p = g.player,
    choices = frequencies(g),
    selected = choices.find((a) => a.id === channel) ?? choices[0]
  const pointer = bearing(p, selected.point)
  const status = objectiveText(g, choices[0].point, key)
  const work = g.tokyo?.work,
    task = g.manhattan?.task,
    d = p.descent
  const urgent = warningText(g)
  const progress =
    p.assist?.progress ??
    p.treatment?.progress ??
    (g.paris?.recording
      ? g.paris.copy
      : work
        ? work.elapsed / panels[work.code].duration
        : (task?.progress ??
          g.manhattan?.passage?.progress ??
          g.extraction?.progress ??
          (g.mission?.transmitting ? g.mission.progress : p.reload || 0)))
  const prompt = g.prompt
  const action =
    treatmentAction(p, key) ||
    (work
      ? key('use') + 'Interrompre · ' + panels[work.code].name
      : prompt
        ? key(prompt.action ?? 'use') + prompt.text + (prompt.carry ? ' · ' + key('carry') + 'Porter' : '')
        : '')
  const nav = work
    ? panels[work.code].name + '  /  ' + Math.ceil(100 * progress) + ' %'
    : selected.name
      ? selected.name + ' · ' + pointer.metres + ' m'
      : status
  const altitude =
    g.phase === 'drop'
      ? Math.ceil(d?.altitude ?? p.y) +
        ' m  /  ' +
        Math.round((d?.speed ?? Math.abs(p.vy ?? 0)) * 3.6) +
        ' km/h'
      : null
  const radio =
    g.phase === 'plane'
      ? (g.flight
          ? g.flight.aid
            ? 'ASTER 07'
            : 'ML 218'
          : g.pilotFlight?.choice
            ? g.pilotFlight.choice === 'relay'
              ? 'SAMIA'
              : 'LINA'
            : 'AC-130J') +
        '   ' +
        Math.max(0, Math.ceil((g.flight?.duration ?? PLANE_TIME) - g.phaseTime)) +
        ' s'
      : altitude
  const heading = ((Math.round((-180 * p.yaw) / Math.PI) % 360) + 360) % 360
  const meds = (p.medkits ?? 0) + (g.raid?.bag.items.medkit ?? 0)
  const gun = tuned(g.weapon, g.phase === 'refuge' && !g.range ? undefined : p.mods)
  return {
    choices,
    channel: selected.id,
    key,
    heading,
    pointer,
    nav,
    status,
    radio,
    alert: alerts(g),
    urgent,
    action,
    progress,
    meds,
    weapon: gun.name,
    kg: g.raid ? weight(g.raid.bag).toFixed(1) : '0',
  }
}
