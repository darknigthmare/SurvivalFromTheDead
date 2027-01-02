import { effect } from './pockets-effect.mjs'
import { sleeves, recipes, recipeGroups, nearestBench, obstruction, recipeError, suitable, carryAllowed, ids } from './field-actions.mjs'
import { readMods, slots, standard, tuned, weapons } from './armory.mjs'
import { fitting, kitLimit, partFits } from './arms.mjs'
import { partGroups, partName } from './part-names.mjs'
import { itemNames, canSearch } from './salvage.mjs'
import { distance } from './sim-space.mjs'

const stamp = (val) => val.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
function preview(g, p, [slot, value]) {
  const row = [...(readMods(p.mods)[g.weapon] ?? standard).padEnd(9, '0')]
  row[slot] = value
  return tuned(g.weapon, { ...p.mods, [g.weapon]: row.join('') })
}
export function equipment(target, g, c, send) {
  if (!target || !canSearch(g) || g.duel || g.war || g.phase === 'plane') return
  const p = g.player,
    gun = tuned(g.weapon, p.mods),
    bag = g.raid.bag,
    rev = p.packRev ?? 0
  const actions = []
  const button = (label, kind, params = {}, blocked = false) => {
    actions.push({ kind, ...params, rev })
    return (
      '<button type="button" class="secondary" data-op="' +
      (actions.length - 1) +
      '" ' +
      (blocked ? 'disabled' : '') +
      '>' +
      label +
      '</button>'
    )
  }
  const bench = nearestBench(g, p)
  // Table de modification : ce qui est monté, ce qui est dans la trousse, et
  // l'effet réel de chaque pièce sur l'arme tenue.
  function modification() {
    const pieces = p.pieces ?? []
    const full = pieces.length >= kitLimit
    const mounted = slots.map((_, slot) => [slot, fitting(g, p, slot)]).filter(([slot, v]) => v && slot !== 4)
    if (!bench && !pieces.length) return ''
    const rows = [
      ...mounted.map(([slot, v]) => `<article>${button('Démonter · ' + partName([slot, v]), 'unmount', { id: slot }, !bench || full)}<small>${partGroups[slot]} · Montée${full ? ' · Trousse pleine' : ''}</small></article>`),
      ...pieces.map((part, id) => {
        const ok = partFits(g.weapon, part)
        return `<article>${button('Monter · ' + partName(part), 'mount', { id }, !bench || !ok)}<small>${partGroups[part[0]]} · ${ok ? effect(gun, preview(g, p, part)) : 'Pas pour cette arme'}</small></article>`
      }),
    ]
    return `<details class="modtable"${bench ? ' open' : ''}><summary>Table de modification · ${gun.name}</summary>
      <small>${bench ? 'Établi à portée · Trousse ' + pieces.length + ' / ' + kitLimit : 'Trousse ' + pieces.length + ' / ' + kitLimit + ' · Approchez un établi pour monter une pièce'}${p.spare ? ' · À la bretelle : ' + weapons[p.spare.id].name : ''}</small>
      ${rows.join('') || '<small>Aucun accessoire. On en trouve sur les établis, dans les caches d’armes et les caisses d’outillage.</small>'}</details>`
  }
  const packs = sleeves(p, gun)
  const health = Math.ceil(100 - (p.fouling ?? 0))
  const peer = (g.mates ?? [])
    .filter((q) => suitable(g, p, q))
    .sort((a, b) => distance(a, p) - distance(b, p))
  const barrier = obstruction(g)
  const jobs = p.haul
    ? button('Déposer la caisse', 'lower')
    : [
        carryAllowed(g, p, c) ? button('Transporter la caisse', 'lift', { id: c.id }) : '',
        barrier && (g.net || barrier.kind === 'bench')
          ? button(barrier.kind === 'bench' ? 'Pousser le banc' : 'Pousser à deux', 'push', {
              id: barrier.id,
            })
          : '',
        barrier?.built ? button('Démonter · 1 pièce', 'strip', { id: barrier.id }) : '',
        ...peer.slice(0, 3).map(
          (q) =>
            `<details><summary>Passer à J${q.slot + 1} · ${stamp(distance(q, p))} m</summary><div class="pack-options">${
              ids
                .filter((k) => bag.items[k])
                .map((key) => {
                  const amount = key === 'ammo' ? Math.min(12, bag.items[key]) : 1
                  return button(itemNames[key] + ' ×' + amount, 'pass', { id: q.slot, key, amount })
                })
                .join('') || '<small>Sac vide</small>'
            }</div></details>`,
        ),
        `<details><summary>Arme · ${gun.name ?? g.weapon} · État ${health} %</summary>
      <div class="pack-options">${button('Examiner', 'inspect')}${gun.laser ? button(p.laserOff ? 'Allumer le laser' : 'Couper le laser', 'laser') : ''}</div>
      <small>${p.stoppage ? 'Incident · Recharger pour déverrouiller' : packs.length ? 'En place · ' + p.ammo + ' sur ' + gun.mag + ' · Choisir la prochaine réserve' : 'Réserve · ' + p.reserve + ' cartouches'}</small>
      <div class="pack-options magazines">${packs.map((n, id) => button('N° ' + (id + 1) + ' · ' + n, 'load', { id }, !!p.reload || p.ammo >= gun.mag || p.stoppage)).join('')}</div>
    </details>`,
        modification(),
        ...Object.entries(recipeGroups).map(([group, title]) => {
          const list = recipes.map((r, id) => [r, id]).filter(([r]) => (r.group ?? 'care') === group)
          if (!list.length) return ''
          const rows = list.map(([r, id]) => {
            const why = recipeError(g, p, bag, r, gun)
            const cost = Object.entries(r.need)
              .map(([k, n]) => `<span${(bag.items[k] ?? 0) < n ? ' class="short"' : ''}>${itemNames[k]} ${bag.items[k] ?? 0}/${n}</span>`)
              .join(' · ')
            return { ok: !why, html:
              '<article>' +
              button(r.name + ' · ' + stamp(r.seconds) + ' s', 'make', { id }, !!why) +
              '<small>' + (cost || 'Réserve') + (why && why !== 'Stock insuffisant' ? ' · ' + why : '') + (r.note ? `<em>${r.note}</em>` : '') + '</small></article>' }
          })
          const count = rows.filter((r) => r.ok).length
          return `<details><summary>${title}${count ? ` <i class="ready">${count} prêt${count > 1 ? 's' : ''}</i>` : ''}</summary>${rows.map((r) => r.html).join('')}</details>`
        }),
      ].join('')
  target.innerHTML = jobs
  for (const b of target.querySelectorAll('[data-op]')) b.onclick = () => send(actions[+b.dataset.op])
}
