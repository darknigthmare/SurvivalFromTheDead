import { local, point } from './vehicle-impact.mjs'
import { clear } from './sim-space.mjs'
import { add } from './scavenger-inventory.mjs'
import { consume } from './scavenger-raid.mjs'
export function rearCompartment(g, p, v, input) {
  if (
    v.lot !== undefined ||
    !['car', 'truck'].includes(v.kind) ||
    !g.raid?.bag ||
    Math.abs(v.v) > 0.15 ||
    p.carryPose ||
    p.treatment
  )
    return false
  const at = local(v, p)
  if (
    at.z < v.length / 2 + 0.24 ||
    at.z > v.length / 2 + 1.6 ||
    Math.abs(at.x) > 0.69 ||
    !clear(p, point(v, 0, v.length / 2), 1, 1, 0, g)
  )
    return false
  const box = (v.box ??= { parts: 2, opened: false })
  const action = box.parts ? 'Prendre 2 pièces' : 'Ranger 2 pièces'
  g.prompt = { action: 'use', text: box.opened ? 'Coffre · ' + action : 'Ouvrir le coffre · ' + v.name }
  if (!input.use) return true
  if (!box.opened) {
    box.opened = true
    box.at = g.time
  } else {
    const bag = g.raid.bag
    const ok = box.parts ? add(bag, 'parts', 2) : consume(bag, 'parts', 2)
    if (ok) box.parts = 2 - box.parts
    g.events.push({
      type: 'message',
      slot: p.slot,
      text: ok
        ? box.parts
          ? 'Coffre · 2 pièces déposées'
          : 'Sac · 2 pièces récupérées'
        : box.parts
          ? 'Sac plein · Pièces conservées'
          : 'Il faut 2 pièces pour remplir le coffre',
    })
    box.opened = false
    box.at = g.time
  }
  g.events.push({ type: 'door', x: p.x, z: p.z })
  return true
}
