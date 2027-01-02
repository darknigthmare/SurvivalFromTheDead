import { fieldPack } from './field-pack.mjs'
import { equipment } from './pockets.mjs'
import { localTasks } from './work-orders.mjs'
import { catalog, weight, value } from './scavenger-inventory.mjs'
import { itemNames, planExchange, kg, nameOf, previewCase } from './salvage.mjs'
import { createCrate } from './models.mjs'
import * as T from 'three'
import './loot.css'

const ids = Object.keys(catalog)
let gl
// The same case, packed with the actual available items. Render only on
// installation, a changed selection or a pointer/keyboard rotation.
function mountPreview(el, source, choose, animate = true) {
  gl ??= new T.WebGLRenderer({ antialias: true, alpha: true })
  const canvas = gl.domElement
  el.append(canvas)
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Aperçu de la caisse. Tournez avec les flèches ou le pointeur.')
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 2, 0.05, 12)
  const box = source.pack ? fieldPack() : createCrate(source.kind)
  const key = new T.DirectionalLight(0xffdfbc, 4.2)
  key.position.set(1, 2, 1.3)
  const rim = new T.DirectionalLight(0xc9f6ff, 3.8)
  rim.position.set(-1.6, 1, -1.7)
  scene.add(box, key, rim, new T.HemisphereLight(0xe4f6ff, 0xa78a71, 1.8))
  let yaw = 0.33,
    pitch = 0.89,
    pointer
  const render = () => {
    if (!canvas.isConnected) return
    const aspect = el.clientWidth / Math.max(1, el.clientHeight)
    gl.setSize(Math.ceil(el.clientWidth * 1.65), Math.ceil(el.clientHeight * 1.65), false)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(Math.max(2.62, 2.94 / aspect))
    camera.position.y += 0.31
    camera.lookAt(0, 0.341, -0.099)
    gl.render(scene, camera)
  }
  let start
  canvas.onpointerup = (e) => {
    if (!start || Math.hypot(start.x - e.clientX, start.y - e.clientY) > 5) return
    const rect = canvas.getBoundingClientRect(),
      ray = new T.Raycaster()
    ray.setFromCamera(
      { x: ((e.clientX - rect.x) * 2) / rect.width - 1, y: 1 - ((e.clientY - rect.y) * 2) / rect.height },
      camera,
    )
    const contents = box.getObjectByName('Contenu')
    const hit = ray.intersectObjects(contents?.children ?? [])[0]
    if (!hit || !contents.visible) return
    if (source.pack) {
      for (const entry of contents.children) {
        entry.position.y = entry === hit.object ? 0.336 : 0.169
        entry.rotation.x = entry === hit.object ? 0.312 : 0
      }
      render()
    }
    choose?.(hit.object.name)
  }
  canvas.onpointerdown = (e) => {
    start = { x: e.clientX, y: e.clientY }
    pointer = [e.clientX, e.clientY]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onlostpointercapture = () => {
    pointer = null
  }
  canvas.onpointermove = (e) => {
    if (!pointer) return
    yaw -= (e.clientX - pointer[0]) * 0.012
    pitch = Math.max(0.22, Math.min(1.47, pitch + (e.clientY - pointer[1]) * 0.009))
    pointer = [e.clientX, e.clientY]
    render()
  }
  canvas.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') yaw += e.key === 'ArrowLeft' ? 0.3 : -0.3
    else pitch = Math.max(0.22, Math.min(1.47, pitch + (e.key === 'ArrowUp' ? 0.12 : -0.12)))
    render()
  }
  const now = performance.now()
  let latest, frame
  function update() {
    if (!el.isConnected || canvas.parentElement !== el) return
    const opened = animate ? Math.min(1, (performance.now() - now) / (source.pack ? 835 : 366)) : 1
    box.userData.animate({ opened, manifest: latest })
    render()
    if (opened < 1) frame = requestAnimationFrame(update)
  }
  return (c) => {
    latest = c
    cancelAnimationFrame(frame)
    update()
  }
}
const tips = {
  ammo: 'Les cartouches rejoignent la réserve au rechargement.',
  medkit: 'Soigne les blessures et freine la contamination.',
  armor: 'La plaque équipe 25 points de protection si possible.',
  water: 'Récupérez jusqu’à 60 points d’endurance.',
  food: 'Récupérez jusqu’à 12 points de vie et 35 points d’endurance.',
  parts: 'Deux pièces pour un leurre ou une réparation. Trois pour une barricade.',
  bandage: 'Arrête un saignement et rend 20 points de vie. Ne freine pas la contamination.',
  cloth: 'Pour un bandage, une bouteille incendiaire ou une poignée.',
  tape: 'Assemble les armes de fortune et répare une lame usée.',
  wood: 'Manche, crosse ou planche à clouter.',
  alcohol: 'Désinfecte un bandage, ou remplit une bouteille incendiaire.',
  flare: 'Visez le ciel pour éclairer le quartier, ou jetez-la au sol pour attirer la horde.',
}
const note = (g) =>
  g.net ? 'L’escouade reste en jeu pendant la fouille.' : 'Vous garderez ces objets si vous survivez.'
export function packHeader(g) {
  const bag = g.raid.bag
  const fill = Math.min(100, (weight(bag) * 100) / bag.capacity)
  return `<div class="pack-meter"><i style="width:${fill}%"></i></div>
 <small>Matériel · ${value(bag)} CR estimés &nbsp; / &nbsp; Place libre · ${kg(Math.max(0, bag.capacity - weight(bag)))}</small>
 <small id="pack-live" aria-live="polite"></small>
 <section id="loot-tray"></section>
 <section id="field-actions"></section>
 ${localTasks(g)
   .filter((t) => t.stage !== 'test')
   .map(
     (t) =>
       '<small>' +
       t.mark +
       ' · ' +
       (t.stage === 'ready'
         ? 'Kit prêt · Réparation au volant ou ligne de secours permanente'
         : t.point.name + ' · 2 pièces') +
       '</small>',
   )
   .join('')}`
}
export function attachManifest(target, g, onCommit, motion = true) {
  if (!target) return
  const c = previewCase(g)
  equipment(document.getElementById('field-actions'), g, c, onCommit)
  const openBag = (el) => {
    const bag = g.raid.bag
    el.innerHTML =
      '<div class="loot-view own-kit"></div><small data-kit-hint>' +
      (Object.keys(bag.items).length
        ? 'Touchez un objet pour le soulever. Faites glisser pour tourner le sac.'
        : 'Poches vides · Approchez une caisse pour trier son contenu.') +
      '</small>'
    try {
      const view = mountPreview(
        el.querySelector('.loot-view'),
        { pack: true },
        (key) =>
          (el.querySelector('[data-kit-hint]').textContent =
            itemNames[key] + ' ×' + (bag.items[key] ?? 0) + ' · ' + tips[key]),
        motion,
      )
      view(bag)
    } catch {
      el.querySelector('.loot-view').remove()
    }
  }
  if (!c) {
    if (!g.vehicle && !g.crossing && g.phase !== 'drop') openBag(target)
    return
  }
  const bag = { capacity: g.raid.bag.capacity, items: { ...g.raid.bag.items } }
  const counts = ids.map(() => 0)
  let cash = false
  const rows = ids
    .map((id, i) => {
      const available = c.items[id] ?? 0,
        held = bag.items[id] ?? 0
      if (!available && !held) return ''
      return `<div class="pick-line" data-row="${i}">
       <div><strong>${itemNames[id]}</strong><small>${kg(catalog[id].mass)} · ${catalog[id].value} CR/u</small></div>
       <b data-case>${available}</b>
       <div class="pick-qty">
         <button type="button" data-count="back" aria-label="Déposer une unité de ${itemNames[id]}">−</button>
         <output>0</output>
         <button type="button" data-count="take" aria-label="Prendre une unité de ${itemNames[id]}">+</button>
       </div>
       <b data-pack>${held}</b>
       <button type="button" data-count="max" aria-label="Prendre le maximum ou déposer la pile de ${itemNames[id]}">Max</button>
    </div>`
    })
    .join('')
  target.classList.add('loot-active')
  target.innerHTML = `<div class="loot-photo">
    <div><small>FOUILLE &nbsp; / &nbsp; N° ${c.id}</small><h3></h3>
    <p data-estimate></p>
    <small data-sound></small></div><div class="loot-view"></div>
 </div>
 <div class="pick-line pick-head"><span>Objet</span><span>Caisse</span><span>Déposer / Prendre</span><span>Sac</span><span></span></div>
 ${rows}
 ${c.cash ? `<label class="cash-pick"><input type="checkbox" name="wallet"> Prendre ${c.cash} CR ${c.kind === 'medical' ? 'avec antidote et comprimé' : ''}</label>` : ''}
 <div class="pick-live" aria-live="polite"></div>
 <small class="pick-help">${note(g)}</small>
 <div class="pick-commands">
 <button type="button" class="secondary" data-fit>Remplir</button>
 <button type="button" class="secondary" data-clear>Effacer</button>
 <button type="button" class="primary" data-commit>Valider</button></div>
 `
  target.querySelector('h3').textContent = nameOf(c)
  let display
  try {
    display = mountPreview(
      target.querySelector('.loot-view'),
      c,
      (key) => {
        if (key === 'cash') return target.querySelector('[name="wallet"]')?.click()
        target.querySelector('[data-row="' + ids.indexOf(key) + '"] [data-count="take"]')?.click()
      },
      motion,
    )
  } catch {
    target.querySelector('.loot-view').remove()
  }
  const wallet = target.querySelector('[name="wallet"]')
  const info = target.querySelector('.pick-live'),
    commit = target.querySelector('[data-commit]')
  function full(i) {
    const id = ids[i],
      old = counts[i]
    counts[i] = 0
    const plan = planExchange(c, bag, counts)
    counts[i] = old
    return Math.min(
      c.items[id] ?? 0,
      Math.max(0, Math.floor((bag.capacity - plan.mass + 1e-8) / catalog[id].mass)),
    )
  }
  function draw(hint) {
    const { error, mass, held, left, given, taken } = planExchange(c, bag, counts)
    for (const line of target.querySelectorAll('[data-row]')) {
      const i = +line.dataset.row,
        id = ids[i]
      line.querySelector('output').textContent = (counts[i] > 0 ? '+' : '') + counts[i]
      line.querySelector('[data-case]').textContent = left.items[id] ?? 0
      line.querySelector('[data-pack]').textContent = held.items[id] ?? 0
      line.querySelector('[data-count=back]').disabled = !held.items[id]
      line.querySelector('[data-count=take]').disabled = !left.items[id]
      const max = line.querySelector('[data-count=max]')
      max.textContent = !c.items[id] ? 'Dépos.' : 'Max'
      max.disabled = c.items[id] ? counts[i] === full(i) : !held.items[id]
      line.classList.toggle('picked', !!counts[i])
    }
    if (wallet) wallet.checked = cash
    target.querySelector('[data-estimate]').textContent =
      'Reste · ' + (value(left) + (cash ? 0 : c.cash)) + ' CR estimés'
    const noisy = c.kind === 'treasure' || taken.parts || given.parts || taken.armor || given.armor
    target.querySelector('[data-sound]').textContent =
      g.phase === 'plane' ? 'Cabine' : noisy ? 'Métal · Bruyant' : 'Manipulation discrète'
    target.querySelector('.pick-help').textContent = hint ?? note(g)
    info.classList.toggle('over', !!error)
    info.textContent =
      (error ? error + ' · ' : 'Sac · ') +
      kg(mass) +
      ' / ' +
      kg(bag.capacity) +
      '    ·    ' +
      value(held) +
      ' CR estimés' +
      (cash ? '    + ' + c.cash + ' CR' : '')
    commit.disabled = !!error || (!cash && !counts.some(Boolean))
    display?.({ ...left, cash: cash ? 0 : c.cash })
  }
  if (wallet)
    wallet.onchange = () => {
      cash = wallet.checked
      draw()
    }
  for (const btn of target.querySelectorAll('[data-count]')) {
    btn.onclick = () => {
      const i = +btn.closest('[data-row]').dataset.row
      const id = ids[i]
      if (btn.dataset.count === 'max') counts[i] = c.items[id] ? full(i) : -(bag.items[id] ?? 0)
      else counts[i] += btn.dataset.count === 'take' ? 1 : -1
      draw(tips[id])
    }
  }
  target.querySelector('[data-fit]').onclick = () => {
    for (let i = 0; i < ids.length; i++) if (counts[i] >= 0) counts[i] = full(i)
    cash = !!c.cash
    draw()
  }
  target.querySelector('[data-clear]').onclick = () => {
    counts.fill(0)
    cash = false
    draw()
  }
  commit.onclick = () => {
    if (!commit.disabled) onCommit({ id: c.id, rev: c.rev, cash, counts: [...counts] })
  }
  draw()
  const toggle = document.createElement('details')
  toggle.innerHTML = '<summary>Voir mes poches</summary><div></div>'
  target.append(toggle)
  toggle.ontoggle = () => {
    if (toggle.open) openBag(toggle.querySelector('div'))
    else {
      const slot = target.querySelector('.loot-view')
      if (gl?.domElement && !slot.contains(gl.domElement)) {
        display = mountPreview(
          slot,
          c,
          (key) => target.querySelector('[data-row="' + ids.indexOf(key) + '"] [data-count="take"]')?.click(),
          false,
        )
        draw()
      }
    }
  }
}
