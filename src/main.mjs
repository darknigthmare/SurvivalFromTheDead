import './style.css'
import './panel.css'
import rifle from './art/rifle.webp'
import smg from './art/smg.webp'
import shotgun from './art/shotgun.webp'
import { $, icon, credit, modeIcon, initArt } from './brand.mjs'
import { reports } from './mission.mjs'
import {
  modes,
  upgrades,
  contracts,
  loadout,
  claim,
  buy,
  record,
  initialBindings,
  commitEquipment,
} from './profile.mjs'
import { createGame, weapons } from './simulation.mjs'
import { Sound } from './sound.mjs'
import { drawMap } from './map.mjs'

import { openStorage } from './storage.mjs'
import { empty, labels as itemNames, describe, prepareLoadout } from './scavenger-raid.mjs'
import { catalog, weight } from './scavenger-inventory.mjs'
const photos = { rifle, smg, shotgun }
let game,
  engine,
  result,
  page,
  waitingKey,
  toastTimer,
  storage,
  equipped = false
try {
  storage = window.localStorage
} catch {}
const store = openStorage(storage),
  p = store.profile,
  settings = p.settings
if (store.isNew && matchMedia('(prefers-reduced-motion: reduce)').matches)
  settings.motion = settings.flashes = false
const sound = new Sound(settings)
const panel = $('#panel')
const fmt = (n) => n.toLocaleString('fr-FR')
const button = (action, label, cls = 'secondary', disabled = false) =>
  `<button class="${cls}" data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`
const balance = (n) => `<span class="balance">${credit} ${fmt(n)}</span>`
const stat = (name, value) => `<div><b>${value}</b><small>${name}</small></div>`
const selected = (on) => (on ? icon('Check') : '')
const weaponLabel = { rifle: 'Fusil d’assaut', smg: 'Pistolet-mitrailleur', shotgun: 'Fusil à pompe' }
const labels = {
  forward: 'Avancer',
  back: 'Reculer',
  left: 'Gauche',
  right: 'Droite',
  jump: 'Sauter',
  sprint: 'Courir',
  use: 'Interagir',
  heal: 'Se soigner',
  reload: 'Recharger',
  melee: 'Corps à corps',
  map: 'Carte',
  view: 'Changer de vue',
  bag: 'Sac à dos',
  ration: 'Ravitaillement',
  decoy: 'Leurre sonore',
  torch: 'Lampe tactique',
}
const keyName = (c) =>
  ({ KeyW: 'Z / W', KeyA: 'Q / A', Space: 'Espace', ShiftLeft: 'Maj', ShiftRight: 'Maj D.' })[c] ||
  c.replace('Key', '').replace('Digit', '')
const names = {
  archives: 'Archives NEX-13',
  licenses: 'Licences',
  bag: 'Sac à dos',
  modes: 'Mode de jeu',
  arsenal: 'Armurerie',
  base: 'Refuge',
  contracts: 'Contrats',
  settings: 'Paramètres',
  controls: 'Commandes',
  guide: 'Guide de survie',
  map: 'Massilia',
  pause: 'En pause',
  abort: 'Abandonner la mission ?',
  failure: 'Embarquement impossible',
}
function toast(text) {
  clearTimeout(toastTimer)
  $('#toast').textContent = text
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 3500)
}
function save() {
  if (!store.save()) toast(store.warning || 'Profil enregistré pour la session uniquement.')
  refresh()
}
function refresh() {
  $('#money').innerHTML = credit + fmt(p.credits)
  $('#sound').innerHTML = icon(settings.muted || !settings.volume ? 'VolumeX' : 'Volume2')
  $('#sound').title = settings.muted || !settings.volume ? 'Activer le son' : 'Couper le son'
  $('#sound').setAttribute('aria-label', $('#sound').title)
  $('#select-mode').innerHTML =
    `${modeIcon(p.mode)}<span class="mode-name">${modes[p.mode][0]}<small>${modes[p.mode][1]}</small></span>${icon('ChevronDown')}`
  $('nav i').hidden = !contracts.some((c, i) => !p.claimed.includes(i) && p[c[2]] >= c[3])
  $('.fullscreen').hidden = !document.fullscreenEnabled
  $('.fullscreen').innerHTML = document.fullscreenElement
    ? icon('Minimize') + 'Quitter le plein écran'
    : icon('Maximize') + 'Plein écran'
  sound.volume()
}
function show(title, body, close = 'close', caption = 'Opération Massilia') {
  const pos = panel.scrollTop
  panel.innerHTML = `<div class="panel-top"><div><small>${caption}</small><h2 id="panelTitle">${title}</h2></div>
    <button class="dismiss" data-action="${close}" aria-label="Fermer">${icon('X')}</button></div><div class="panel-body">${body}</div>`
  if (!panel.open) panel.showModal()
  panel.scrollTop = pos
}
const setting = (key, name) =>
  `<label class="row">${name}<input type="checkbox" data-setting="${key}" ${settings[key] ? 'checked' : ''}></label>`
const slider = (key, name, min = 0) =>
  `<label class="row">${name}<input type="range" min="${min}" max="100" value="${settings[key]}" data-setting="${key}"><output>${settings[key]}</output></label>`
const visiting = () => game?.phase === 'refuge'
const inventory = (bag) =>
  `<div class="items">${Object.entries(catalog)
    .map(
      ([k, item]) =>
        `<div class="${bag.items[k] ? 'stocked' : ''}"><small>${itemNames[k]}</small><b>${bag.items[k] || 0}</b> <span>${item.mass.toLocaleString('fr-FR')} kg/u</span></div>`,
    )
    .join('')}</div>`
const pages = {
  licenses: () => '<pre id="licenses"></pre>',
  bag: () => `<div class="row"><b>${weight(game.raid.bag).toFixed(1)} / 15 kg</b>${balance(game.player.loot)}</div>
    ${inventory(game.raid.bag)}
    <p>Les objets de ce sac et les crédits rejoindront la réserve si vous survivez. Les munitions et protections sont utilisées automatiquement.</p>
    ${button('decoy', 'Lancer un leurre · 2 pièces', 'secondary', game.phase !== 'ground' || !(game.raid.bag.items.parts >= 2) || !!game.decoy)}
    ${button('ration', 'Se ravitailler', 'secondary', !(game.raid.bag.items.food || game.raid.bag.items.water))}
    ${button('resume', 'Reprendre', 'primary')}`,
  archives: () =>
    `<p>Opération Signal perdu · Récupérez un enregistrement dans l’épave, défendez le relais pendant six secondes et évacuez pour sauver la bande.</p>` +
    reports
      .map(
        (
          r,
          i,
        ) => `<article class="recording"><small>CANAL 0${i + 1}  /  ${i < p.archives ? r.faction : r.site}</small><h3>${i < p.archives ? r.title : 'Bande chiffrée'}</h3>
      ${i < p.archives ? `<p>${r.time} — « ${r.text} »</p>` : `<p>${i === p.archives ? 'Prochaine transmission' : 'Archive verrouillée'}</p>`}</article>`,
      )
      .join('') +
    button('base', 'Retour au refuge'),
  modes: () =>
    Object.entries(modes)
      .map(([id, [name, tag, desc]]) =>
        button(
          'mode-' + id,
          `${modeIcon(id)}<div><small>${tag}</small><h3>${name}</h3><p>${desc}</p></div>${selected(p.mode === id)}`,
          'choice ' + (p.mode === id ? 'active' : ''),
        ),
      )
      .join(''),
  arsenal: () =>
    Object.entries(weapons)
      .map(([id, w]) =>
        button(
          'gun-' + id,
          `<div class="weapon"><img src="${photos[id]}" alt=""><small>${weaponLabel[id]}</small><h3>${w.name}</h3>
     <div class="stats">${stat('Dégâts', w.damage + (w.pellets > 1 ? ' × ' + w.pellets : ''))}${stat('Coups/min', w.rpm)}${stat('Chargeur', w.mag)}${stat('Portée', w.range + ' m')}</div></div>${selected(p.weapon === id)}`,
          'choice ' + (p.weapon === id ? 'active' : ''),
        ),
      )
      .join('') + button('close', 'Valider le paquetage', 'primary'),
  base: () => `<div class="row"><h3>Réserve</h3>${balance(p.credits)}</div>
    ${visiting() ? button('resume', 'Continuer la visite', 'primary') : button('visit', 'Explorer le refuge  ' + icon('ChevronsRight'), 'primary')}
    <div class="stats">${stat('Sorties', p.games)}${stat('Extractions', p.evacs)}${stat('Victoires', p.wins)}${stat('Éliminations', p.infected + p.rivals)}</div>
    ${button('archives', icon('Radio') + ' Archives NEX-13 · ' + Math.min(reports.length, p.archives) + ' / ' + reports.length)}
    ${p.mode === 'hardcore' ? '<p>En mode extrême, le lot et les renforts achetés restent au refuge.</p>' : ''}
    <h3>Équipement de départ</h3><p>${weapons[p.weapon].name} · ${loadout(p).armor} d’armure · ${loadout(p).medkits} soins</p>
    ${Object.entries(upgrades)
      .map(
        ([id, [name, desc, cost]]) =>
          `<div class="row"><div><b>${name}</b><p>${desc}</p></div>${button('buy-' + id, p[id] ? 'Équipé' : balance(cost), 'secondary', p[id] || p.credits < cost || (id === 'insurance' && !p.kit && !p.vest))}</div>`,
      )
      .join('')}
    <small>Chaque renfort sert pour une sortie.</small><h3>Entrepôt</h3>${inventory(store.stash)}
    <p>Lot disponible pour une sortie · ${describe(prepareLoadout(store.stash).raid.bag)}</p>
    ${button('equip', equipped ? 'Laisser le lot au refuge' : 'Emporter ce lot', 'secondary', empty(store.stash) || p.mode === 'hardcore')}`,
  contracts: () =>
    contracts
      .map(([name, desc, k, n, reward], i) => {
        const amount = Math.min(n, p[k]),
          complete = p.claimed.includes(i)
        return `<div class="row contract"><div><b>${name}</b><p>${desc} · ${amount}/${n}</p><progress value="${amount}" max="${n}"></progress></div>
      ${button('claim-' + i, complete ? 'Reçu' : (amount >= n ? 'Retirer ' : '') + balance(reward), 'secondary', amount < n || complete)}</div>`
      })
      .join(''),
  settings: () =>
    slider('volume', 'Volume') +
    setting('muted', 'Couper le son') +
    slider('sensitivity', 'Sensibilité') +
    slider('fov', 'Champ de vision', 55) +
    `<label class="row">Qualité graphique<select data-setting="quality">${[
      ['auto', 'Automatique'],
      ['low', 'Performance'],
      ['high', 'Haute'],
    ]
      .map(([k, name]) => `<option value="${k}" ${k === settings.quality ? 'selected' : ''}>${name}</option>`)
      .join('')}</select></label>` +
    setting('third', 'Vue à la troisième personne') +
    setting('motion', 'Balancement de caméra') +
    setting('flashes', 'Éclairs et flash lumineux au tir') +
    setting('radar', 'Minicarte en mission') +
    setting('help', 'Aide des commandes en jeu') +
    setting('contrast', 'Viseur contrasté') +
    button('controls', 'Commandes et raccourcis') +
    button('licenses', 'Licences'),
  controls:
    () => `<p>Déplacez la souris pour regarder. Clic gauche pour tirer, clic droit pour viser. Échap ou P met la partie en pause.</p>
    <div class="bindings">${Object.entries(labels)
      .map(([k, l]) =>
        button(
          'key-' + k,
          l + '<kbd>' + (waitingKey === k ? '…' : keyName(settings.keys[k])) + '</kbd>',
          'binding',
        ),
      )
      .join('')}</div>
    <p>${waitingKey ? 'Appuyez sur une lettre, un chiffre, Maj ou Espace. P est réservé à la pause. Échap annule.' : 'Sélectionnez une action pour modifier sa touche. Les déplacements suivent la position des touches sur le clavier.'}</p>
    <p>Sur écran tactile, faites glisser le pouce gauche pour marcher et le droit pour regarder. Écartez le pouce gauche pour courir.</p>
    ${button('reset', 'Rétablir les touches')}`,
  guide: () =>
    [
      [
        'Plane',
        'Vol contaminé',
        'NEX-13 a atteint la soute. Abattez l’infecté et foncez vers la rampe ouverte. Sautez au signal ou attendez le largage automatique. Dirigez votre parachute pour choisir votre arrivée.',
      ],
      [
        'Package',
        'Fouiller Massilia',
        'Les caisses contiennent des crédits, des munitions, des plaques ou des soins. Une trousse restaure la santé et freine l’infection. Consultez le sac pour voir les ressources trouvées. La mort vous fait perdre le butin.',
      ],
      [
        'Biohazard',
        'Survivre à la horde',
        'Les tirs attirent les infectés. Deux pièces du sac permettent de lancer un leurre sonore. Pendant six secondes, les infectés proches se détournent, sauf ceux déjà au contact.',
      ],
      [
        'Radio',
        'Signal perdu',
        'Visez le nord-ouest en parachute. Fouillez le boîtier orange de l’épave puis activez le relais au losange ambre. Tenez six secondes dans un rayon de quatre mètres. Le code ouvre le bunker des douanes. Retrouvez les enregistrements au refuge après votre retour.',
      ],
      [
        'ShieldAlert',
        'Reconnaître les infectés',
        'Les dormeurs se relèvent au bruit. Un hurleur attire la horde et les grimpeurs passent les barrières. Visez la tête des blindés. De nuit, esquivez la charge des nocturnes.',
      ],
      [
        'Map',
        'Quitter le port',
        'Appelez l’hélicoptère sur une balise verte ou rejoignez l’embarcadère au nord. Le bateau attire moins d’infectés à l’appel. Tenez la position 8 secondes pour emporter votre butin et 50 crédits. Dernier en vie en mode compétitif ? Vous repartez avec 200 crédits de prime.',
      ],
    ]
      .map(
        ([ico, title, text]) =>
          `<div class="guide">${icon(ico)}<div><h3>${title}</h3><p>${text}</p></div></div>`,
      )
      .join('') + button('controls', 'Commandes'),
  map: () =>
    `<canvas id="tactical" width="720" height="720"></canvas><p>${p.mode === 'royale' ? 'Évacuation verrouillée. Restez le dernier en vie.' : 'H en vert indique une piste pour l’hélicoptère. B en bleu indique le bateau.'} Le losange ambre indique l’épave ou le relais. Le S marque le sas des douanes quand il est accessible.</p>`,
  pause: () =>
    button('resume', 'Reprendre', 'primary') +
    (visiting()
      ? button('deploy', 'Se déployer') + button('base', 'Entrepôt')
      : button('map', 'Carte tactique') + button('bag', 'Sac à dos')) +
    button('settings', 'Paramètres') +
    button('controls', 'Commandes') +
    (visiting() ? button('home', 'Accueil') : button('abort', 'Abandonner')),
  abort: () =>
    '<p>Vous perdrez votre butin et les renforts sans assurance.</p>' +
    button('resume', 'Reprendre', 'primary') +
    button('leave', 'Confirmer l’abandon'),
  failure: () =>
    '<p>Vérifiez que WebGL 2 est disponible et que l’accélération graphique de votre navigateur est activée.</p>' +
    button('home', 'Retour à l’accueil'),
  result: () => {
    const a = game.player
    return `<div class="stats">${stat('Durée', Math.floor(game.time / 60) + 'm ' + Math.floor(game.time % 60) + 's')}${stat('Infectés', a.infectedKills)}${stat('Rivaux', a.rivalKills)}${stat('Vagues', game.wave)}</div>
      <div class="row">${result.secured ? 'Butin sécurisé' : game.outcome === 'dead' ? 'Butin perdu' : 'Butin'} ${balance(a.loot)}</div>
      <p>${game.outcome === 'dead' ? 'Sac perdu' : 'Objets rapportés'} · ${result.items}</p><small>${result.notice}</small>
      ${result.recovered ? `<p>Assurance · ${result.recovered} de retour au refuge</p>` : ''}
      ${result.archive ? `<article class="recording"><small>${result.archive.faction} · ${result.archive.time}</small><h3>${result.archive.title}</h3><p>${result.archive.text}</p></article>` : ''}
      <div class="row">Prime de mission ${balance(result.bonus)}</div><div class="row"><h3>Réserve du refuge</h3>${balance(p.credits)}</div>
      ${button('deploy', 'Rejouer', 'primary')}${button('home', 'Retour au menu')}`
  },
}
function open(name) {
  if (page !== name) panel.scrollTop = 0
  page = name
  const titles = { victory: 'Dernier survivant', dead: 'Mort en mission', extracted: 'Extraction réussie' }
  show(
    page === 'result' ? titles[game.outcome] : names[page],
    pages[name](),
    page === 'pause' ? 'resume' : 'close',
    page === 'result' ? modes[p.mode][0] : 'Opération Massilia',
  )
  if (name === 'licenses') $('#licenses').textContent = __LICENSES__
  if (name === 'map') drawMap($('#tactical').getContext('2d'), game, p.mode)
}
function close() {
  waitingKey = null
  if (page === 'archives') return open('base')
  if (page === 'licenses') return open('settings')
  if (game && !game.outcome) {
    if (visiting() || page === 'pause' || engine.quick === page) resume()
    else open('pause')
  } else if (game) home()
  else {
    page = null
    panel.close()
  }
}
function home() {
  engine?.stop()
  sound.stop()
  page = game = null
  panel.close()
  $('#mission').hidden = true
  $('#lobby').hidden = false
  refresh()
}
function pause(request) {
  if (!game || game.outcome || panel.open) return
  engine.pause()
  engine.quick = visiting() ? null : request
  sound.stop()
  open(engine.quick || 'pause')
}
function resume() {
  panel.close()
  page = null
  sound.unlock()
  engine.resume()
}
function finish() {
  engine.pause()
  sound.stop()
  result = { ...record(p, game), ...store.settle(game.raid, game.outcome) }
  save()
  open('result')
}
function station(name) {
  if (name === 'home') return home()
  if (name === 'deploy') return deploy()
  engine.pause()
  sound.stop()
  open(name)
}
async function deploy(visit = false) {
  if (!$('#loading').hidden) return
  panel.close()
  $('#loading').hidden = false
  sound.unlock()
  try {
    if (!engine) {
      const { GameClient } = await import('./client.mjs')
      const { preparePort } = await import('./port-media.mjs')
      const { prepareWreck } = await import('./crash-art.mjs')
      await Promise.all([preparePort(), prepareWreck()])
      engine = new GameClient(settings, sound, pause, finish, station)
    }
    const withdrawal = !visit && equipped && p.mode !== 'hardcore' ? store.prepareWithdrawal() : null
    game = visit
      ? (await import('./refuge.mjs')).createVisit()
      : createGame({ ...loadout(p), raid: withdrawal?.raid })
    $('#mission').hidden = false
    $('#mission').classList.toggle('visiting', visit)
    $('#lobby').hidden = true
    engine.start(game)
    // Commit only after the first successful render, before the next animation frame.
    if (withdrawal && !withdrawal.commit()) {
      home()
      toast(store.warning || 'Retrait annulé. Réserve vide ou stockage indisponible.')
      equipped = false
      return
    }
    if (!visit) {
      equipped = false
      commitEquipment(p, game)
    }
    save()
    page = null
  } catch (err) {
    console.error(err)
    home()
    open('failure')
  } finally {
    $('#loading').hidden = true
  }
}
function action(value) {
  const [a, v] = value.split('-')
  if (a !== 'key') waitingKey = null
  sound.unlock()
  if (a !== 'sound') sound.fx('click')
  if (a !== 'pause' && Object.hasOwn(pages, a)) return open(a)
  switch (a) {
    case 'home':
      home()
      break
    case 'deploy':
      deploy()
      break
    case 'visit':
      deploy(true)
      break
    case 'ration':
    case 'decoy':
      resume()
      engine.controls.press[a] = true
      break
    case 'equip':
      equipped = !equipped
      open('base')
      break
    case 'pause':
      pause()
      break
    case 'resume':
      resume()
      break
    case 'leave':
      game.outcome = 'dead'
      finish()
      break
    case 'close':
      close()
      break
    case 'key':
      waitingKey = v
      open('controls')
      break
    case 'reset':
      settings.keys = { ...initialBindings }
      save()
      open('controls')
      break
    case 'mode':
      p.mode = v
      save()
      close()
      break
    case 'gun':
      p.weapon = v
      save()
      open('arsenal')
      break
    case 'buy':
      buy(p, v)
      save()
      open('base')
      break
    case 'claim':
      claim(p, Number(v))
      save()
      open('contracts')
      break
    case 'sound':
      settings.muted = Boolean(!settings.muted && settings.volume)
      settings.volume ||= 65
      save()
      sound.fx('click')
      break
    case 'fullscreen':
      ;(document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => toast('Plein écran indisponible dans cette fenêtre.'))
  }
}
document.addEventListener('keydown', (e) => {
  if (waitingKey) {
    e.preventDefault()
    if (e.code === 'Escape') waitingKey = null
    else if (/^(Key[A-OQ-Z]|Digit[0-9]|Space|ShiftLeft|ShiftRight)$/.test(e.code)) {
      const other = Object.keys(settings.keys).find((k) => settings.keys[k] === e.code)
      if (other) settings.keys[other] = settings.keys[waitingKey]
      settings.keys[waitingKey] = e.code
      waitingKey = null
      save()
    }
    open('controls')
  } else if (
    game &&
    panel.open &&
    !game.outcome &&
    !e.repeat &&
    (e.code === 'KeyP' || ((page === 'map' || page === 'bag') && e.code === settings.keys[page]))
  ) {
    e.preventDefault()
    resume()
  }
})
document.addEventListener('click', (e) => {
  const target = e.target.closest('button[data-action]')
  if (target) action(target.dataset.action)
})
panel.addEventListener('cancel', (e) => {
  e.preventDefault()
  close()
})
panel.addEventListener('click', (e) => {
  const r = panel.getBoundingClientRect()
  if (
    e.target === panel &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    close()
})
panel.addEventListener('input', (e) => {
  const el = e.target,
    k = el.dataset.setting
  if (!k) return
  settings[k] = el.type === 'range' ? Number(el.value) : el.type === 'checkbox' ? el.checked : el.value
  if (el.type === 'range') el.nextElementSibling.value = el.value
  if (k === 'volume' && settings.muted) {
    settings.muted = false
    panel.querySelector('[data-setting=muted]').checked = false
  }
  save()
})
document.addEventListener('fullscreenchange', refresh)
initArt()
refresh()
if (store.warning) toast(store.warning)
