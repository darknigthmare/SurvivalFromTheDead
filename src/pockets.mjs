import { sleeves, recipes, obstruction, recipeError, suitable, carryAllowed, ids } from './field-actions.mjs'
import { tuned } from './armory.mjs'
import { itemNames, canSearch } from './salvage.mjs'
import { distance } from './sim-space.mjs'

const stamp = (val) => val.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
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
        `<details><summary>Fabrication et entretien</summary>${recipes
          .map((r, id) => {
            const why = recipeError(g, p, bag, r, gun)
            const cost = Object.entries(r.need)
              .map(([k, n]) => itemNames[k] + ' ×' + n)
              .join(' · ')
            return (
              '<article>' +
              button(r.name + ' · ' + stamp(r.seconds) + ' s', 'make', { id }, !!why) +
              '<small>' +
              (cost || 'Réserve') +
              (why ? ' · ' + why : '') +
              '</small></article>'
            )
          })
          .join('')}</details>`,
      ].join('')
  target.innerHTML = jobs
  for (const b of target.querySelectorAll('[data-op]')) b.onclick = () => send(actions[+b.dataset.op])
}
