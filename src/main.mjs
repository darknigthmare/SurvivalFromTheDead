import { asterReport, wardBoard } from './aster-record.mjs'
import {battleJournal} from './relay-aftermath.mjs'
import { journal } from './careers.mjs'
import { cities as earthCities, site } from './earth-space.mjs'
import { globeMenu, attachGlobe } from './earth-globe.mjs'
import { channels, channelPanel } from './channels.mjs'
import './style.css'
import { packHeader, attachManifest } from './loot-ui.mjs'
import './panel.css'
import './flight.css'
import { arsenal, browseFamily, workshop, modAction, inspectWeapon, planPanel } from './workshop.mjs'
import { changePlan } from './weapon-plans.mjs'
import { blades, issueBlade } from './blade-catalog.mjs'
import { grenades, issued, readGrenade } from './throwable-catalog.mjs'
import { equipRange } from './range-trial.mjs'
import { startDrill, leaveDrill, isExercise } from './dodge.mjs'
import { drillInfo, drillResult } from './dodge-ui.mjs'
import { issueGun } from './armory.mjs'
import { flights } from './flight-layout.mjs'
import { altitudes, rescueHeight } from './deployment.mjs'
import { flightResult } from './flight-panel.mjs'
import { recordFlight } from './flight.mjs'
import { $, icon, credit, modeIcon, initArt } from './brand.mjs'
import { roster, startWatch, earnHire, requests } from './watch.mjs'
import { returnBoard, returnDialogue, reserveParcel } from './refuge-return.mjs'
import { buildBase, assign, basePanel, staff } from './base.mjs'
import { fieldHooks } from './vehicles.mjs'
import { marketPanel } from './market-panel.mjs'
import { accessKey, showPost } from './outpost-panel.mjs'
import { postText } from './outpost.mjs'
import { joinSquad } from './online.mjs'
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
import { resumeTrails, saveTrail, clearTrail } from './earth-save.mjs'
import { createGame, weapons } from './simulation.mjs'
import { Sound } from './sound.mjs'
import { bindChart } from './earth-control.mjs'
import { drawMap } from './map.mjs'

import { openStorage } from './storage.mjs'
import { empty, labels as itemNames, describe, prepareLoadout } from './scavenger-raid.mjs'
import { catalog, weight } from './scavenger-inventory.mjs'
let connection,
  game,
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
const labels = {
  forward: 'Avancer',
  back: 'Reculer',
  left: 'Gauche',
  right: 'Droite',
  jump: 'Sauter',
  sprint: 'Courir',
  use: 'Interagir',
  heal: 'Se soigner',
  aid: 'Comprimer la plaie d’un allié',
  reload: 'Recharger',
  melee: 'Corps à corps',
  grenade: 'Lancer l’engin',
  swap: 'Changer d’arme',
  flare: 'Fusée éclairante',
  map: 'Carte',
  view: 'Changer de vue',
  bag: 'Sac à dos',
  ration: 'Ravitaillement',
  decoy: 'Leurre sonore',
  torch: 'Lampe tactique',
  inspect: 'Consulter le terminal',
  crouch: 'S’accroupir ou se relever',
  leanLeft: 'Se pencher à gauche',
  leanRight: 'Se pencher à droite',
  listen: 'Écouter la balise (maintenir)',
  build: 'Barricade',
  carry: 'Porter ou déposer',
  speak: 'Voix de proximité',
  radio: 'Radio de l’escouade',
  antidote: 'Antidote NEX-13',
  tablet: 'Prendre un antalgique',
}
const keyName = (c) =>
  ({ KeyW: 'Z / W', KeyA: 'Q / A', Space: 'Espace', ShiftLeft: 'Maj', ShiftRight: 'Maj D.' })[c] ||
  c.replace('Key', '').replace('Digit', '')
const invite = new URLSearchParams(location.search).get('salon')
const invited = /^[A-F0-9]{6}(?:[2-9]|[1-9][0-9]|100)$/.test(invite)
const locked = invited && accessKey
const names = {
  watchInfo: 'Veille de nuit',
  drillInfo: 'École d’esquive',
  drillResult: 'Bilan de la séance',
  watchResult: 'Bilan de la défense',
  dialogue: 'Personnel du refuge',
  recruit: 'Missions de recrutement',
  construction: 'Développer le refuge',
  squad: 'Escouade',
  market: 'Marché du Poste Nord',
  waiting: 'Formation de l’escouade',
  offline: 'Connexion indisponible',
  archives: 'Archives NEX-13',
  channels: 'Réseau d’urgence',
  licenses: 'Licences',
  bag: 'Sac à dos',
  atlas: 'Choisir le secteur',
  modes: 'Mode de jeu',
  arsenal: 'Armurerie',
  workshop: 'Atelier d’armes',
  plans: 'Mes configurations',
  base: 'Refuge',
  journal: 'Journal de service',
  contracts: 'Contrats',
  settings: 'Paramètres',
  controls: 'Commandes',
  guide: 'Guide de survie',
  map: 'Carte tactique',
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
  const saved = store.save()
  if (!saved) toast(store.warning || 'Profil enregistré pour la session uniquement.')
  refresh()
  return saved
}
function refresh() {
  $('#money').innerHTML = credit + fmt(p.credits)
  $('#sound').innerHTML = icon(settings.muted || !settings.volume ? 'VolumeX' : 'Volume2')
  $('#sound').title = settings.muted || !settings.volume ? 'Activer le son' : 'Couper le son'
  $('#sound').setAttribute('aria-label', $('#sound').title)
  $('#select-mode').innerHTML =
    `${modeIcon(p.mode)}<span class="mode-name">${modes[p.mode][0]}<small>${p.mode === 'earth' ? earthCities[p.sector].city + ' · ' + flights[p.flight][0] : p.mode === 'coop' ? modes[p.mode][1] : (p.mode === 'signal' ? 'Opération' : 'Solo') + '  ·  ' + flights[p.flight][0]}</small></span>${icon('ChevronDown')}`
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
const altitudeChoice = () =>
  `<label class="row">Mon secours HALO<select data-setting="autoDeploy">${altitudes
    .map((m) => `<option value="${m}" ${settings.autoDeploy === m ? 'selected' : ''}>${m} m</option>`)
    .join('')}</select></label>`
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
  drillInfo: () => drillInfo(p, button),
  drillResult: () => drillResult(game, button),
  dialogue: () =>
    game.speaker.returned13 ? returnDialogue(game, button) :
    `<h3>${staff[game.speaker.person][0]}</h3><blockquote>« ${game.speaker.line} »</blockquote>${button('guard-' + game.speaker.person, 'Confier la garde', 'primary', p.base.duty === game.speaker.person)}${button('resume', 'Continuer la visite')}`,
  watchInfo: () =>
    `<p>Des infectés entrent par la galerie du stand de tir. Repoussez les 15 intrus avant qu’ils ne brisent la grille. Visez la tête et rechargez entre deux assauts. Le premier succès débloque la prime du Dernier verrou.</p>${button('defend', 'Prendre la garde', 'primary')}${button('base', 'Retour au refuge')}`,
  watchResult: () =>
    `<h3>${game.watch.life ? 'Grille sécurisée' : 'Grille enfoncée'}</h3><div class="row">Infectés abattus <b>${game.watch.kills} / 15</b></div><div class="row">Intégrité de la grille <b>${game.watch.life} %</b></div>${button('endwatch', 'Revenir au refuge', 'primary')}${button('home', 'Accueil')}`,
  recruit: () =>
    '<p>Alimentez un poste pour ouvrir sa mission. Réussissez-la au cours d’une sortie solo standard pour recruter gratuitement le spécialiste. Une seule demande à la fois.</p>' +
    Object.entries(requests)
      .map(([id, [text]]) => {
        const [name, need] = staff[id],
          hired = p.base.hires.includes(id)
        return `<article class="recording"><h3>${name}</h3><p>${text}</p>${button('request-' + id, hired ? 'Recruté' : !p.base[need] ? 'Poste requis' : p.base.request === id ? 'Mission active' : 'Accepter la mission', 'secondary', hired || !p.base[need] || p.base.request === id)}</article>`
      })
      .join('') +
    button('construction', 'Développer le refuge') +
    button('base', 'Retour'),
  construction: () => basePanel(p, button, balance),
  market: () => '<section id="market"></section>' + button('squad', 'Retour au salon'),
  squad: () => `${invited ? '<h3>Invitation · Salon ' + invite.slice(0, 6) + '</h3>' : ''}
    <label class="row">Taille de l’équipe<select id="teamSize" ${locked ? 'disabled' : ''}><option value="2">Duo</option><option value="3">Trio</option><option value="4">Quatuor</option><option value="6">6 · PvP 3 contre 3</option><option value="8">8 · PvP 4 contre 4</option><option value="16">16 · Vedette 8 contre 8</option><option value="32">32 · Vedette 16 contre 16</option><option value="64">64 · Vedette 32 contre 32</option><option value="100">100 · Vedette 50 contre 50</option></select></label>
    <label class="row">Opération<select id="teamFormat"><option value="coop">Expédition</option><option value="duel">PvP · Carrefour</option><option value="ferry">PvP · Dernière vedette</option></select></label>
    <label class="row" id="voteFlight">Vote pour le vol<select id="teamFlight">${Object.entries(flights)
      .map(([id, f]) => `<option value="${id}" ${p.flight === id ? 'selected' : ''}>${f[0]}</option>`)
      .join('')}</select></label>
    <label class="row" id="voteOperation">Vote pour la destination<select id="teamOperation"><option value="port">Port de Massilia</option><option value="bunker">Douanes · Bunker</option><option value="alps">Alpes · White Death</option><option value="paris">Paris · Last Republic</option><option value="nyc">New York · Manhattan</option><option value="monaco">Monaco · Port Hercule</option><option value="tokyo">Tokyo · Ligne de nuit</option></select></label>
    <label class="row">Saut du groupe · choix du premier arrivé<select id="teamJump"><option value="halo">HALO</option><option value="express" ${p.halo ? '' : 'selected'}>Express · 6 s</option></select></label>
    ${altitudeChoice()}
    <small id="formatHelp"></small>
    <label class="row">Code privé<input id="teamCode" type="text" maxlength="10" inputmode="text" placeholder="Facultatif" autocomplete="off" ${locked ? 'readonly' : ''}></label>
    ${locked ? '<section class="post-info" id="postPanel" aria-live="polite">Liaison avec le Poste Nord…</section>' : '<p>Laissez le code vide pour la recherche automatique. Entre amis, ouvrez le lien du lanceur pour accéder au poste partagé ou utilisez un code commun de 4 à 10 caractères.</p>'}
    ${
      locked
        ? `<label class="row">Se préparer au refuge ensemble<input type="checkbox" id="teamVisit"></label>
    <label class="row">Voix de l’escouade<input type="checkbox" id="teamVoice"></label>
    <label class="row" id="voiceModeRow" hidden>Accès audio<select id="teamVoiceMode">
      <option value="listen">Écouter uniquement</option>
      <option value="talk" ${window.isSecureContext ? '' : 'disabled'}>Parler et écouter</option>
    </select></label>
    <small>${window.isSecureContext ? 'En mode Parler, maintenez ' + keyName(settings.keys.speak) + ' pour parler à 26 m ou ' + keyName(settings.keys.radio) + ' pour la radio.' : 'Écoute seule sur HTTP distant. Le micro nécessite HTTPS ou localhost.'} L’hôte relaie la voix sans l’enregistrer.</small>`
        : ''
    }
    ${locked ? button('market', 'Marché et compte') : ''}
    ${button('join', invited ? 'Rejoindre le salon' : 'Chercher des partenaires', 'primary')}
    <small>Le premier saut lance la descente du groupe. ${keyName(settings.keys.carry)} pour porter un blessé ou aider le porteur. ${keyName(settings.keys.aid)} pour comprimer une plaie. ${keyName(settings.keys.use)} pour le relever au sol. Rejoignez la même sortie, à pied. La partie continue dans les menus.</small>`,
  waiting: () =>
    `<small id="teamProfile"></small><p id="teamStatus" role="status">Connexion au serveur…</p>${button('close', 'Annuler la recherche')}`,
  offline: () =>
    `<p>Ce salon est indisponible ou le serveur de jeu ne répond pas. Vérifiez le code, la taille et la connexion. La version autonome et un hébergement statique sans serveur WebSocket permettent le jeu solo.</p>${button('squad', 'Réessayer', 'primary')}${button('modes', 'Changer de mode')}`,
  licenses: () => '<pre id="licenses"></pre>',
  bag: () => `<div class="row"><b>${weight(game.raid.bag).toFixed(1)} / 15 kg</b>${balance(game.player.loot)}</div>
    ${packHeader(game)}
    ${game.post ? '<small>' + postText(game.post) + '</small>' : ''}
    ${game.net || (game.sos?.transfer && (game.sos.phase === 'escort' || game.sos.second?.phase === 'escort')) ? button('carry', !game.net ? 'Transférer le blessé · Ambulance' : game.player.carryPose ? 'Déposer le blessé' : 'Porter un blessé ou aider un porteur', 'secondary', !!game.vehicle || !game.player.hp) : ''}
    ${inventory(game.raid.bag)}
    ${button('tablet', 'Antalgique × ' + (game.player.trauma?.tablets ?? 0) + ' · 15 PV et 20 s de répit', 'secondary', !game.player.trauma?.tablets || !!game.player.trauma.relief)}
    ${button('antidote', 'Antidote · ' + (game.player.trauma?.doses ? game.player.trauma.doses + ' dose(s)' : '1 soin + 2 pièces'), 'secondary', !!game.player.trauma?.immune)}
    <p>Les objets de ce sac et les crédits rejoindront la réserve si vous survivez. Les munitions et protections sont utilisées automatiquement.</p>
    ${game.phase === 'ground' ? button('build', 'Fabriquer une barricade · 3 pièces', 'secondary', !!game.vehicle || !(game.raid.bag.items.parts >= 3)) : ''}
    ${button('decoy', 'Lancer un leurre · 2 pièces', 'secondary', !['ground', 'metro', 'heights', 'alps', 'bunker', 'paris', 'earth', 'tokyo'].includes(game.phase) || !(game.raid.bag.items.parts >= 2) || !!game.decoy)}
    <small>Antidote · Protège du NEX-13 pendant 45 s. À couvert, Soin traite aussi les fractures, les saignements et les doigts luxés. Un antalgique atténue la gêne au rechargement.</small>
    ${button('ration', 'Se ravitailler', 'secondary', !(game.raid.bag.items.food || game.raid.bag.items.water))}
    ${button('resume', 'Reprendre', 'primary')}`,
  channels: () => channelPanel(p, button),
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
  atlas: () => globeMenu(p),
  modes: () =>
    `<small>Départ solo</small><div class="boarding-choice" role="group" aria-label="Départ solo">
      ${Object.entries(flights)
        .map(
          ([id, [label]]) =>
            `<button data-action="flight-${id}" aria-pressed="${p.flight === id}">${selected(p.flight === id)} ${label}</button>`,
        )
        .join('')}
    </div><p>${flights[p.flight][1]}</p>
    <div class="boarding-choice insertion" role="group" aria-label="Insertion">
    <button data-action="jumpstyle-halo" aria-pressed="${p.halo}">${selected(p.halo)} HALO</button>
    <button data-action="jumpstyle-express" aria-pressed="${!p.halo}">${selected(!p.halo)} Express · 6 s</button></div>
    ${p.halo ? altitudeChoice() : ''}
    <p>${p.halo ? 'Survol puis chute libre. Appuyez sur ' + keyName(settings.keys.jump) + ' pour ouvrir la voile avant le secours.' : 'Voile automatique à la sortie. Choisissez HALO pour ouvrir vous-même.'}</p>` +
    Object.entries(modes)
      .map(([id, [name, tag, desc]]) =>
        button(
          'mode-' + id,
          `${modeIcon(id)}<div><small>${tag}</small><h3>${name}</h3><p>${desc}</p></div>${selected(p.mode === id)}`,
          'choice ' + (p.mode === id ? 'active' : ''),
        ),
      )
      .join(''),
  workshop: () => workshop(p),
  plans: () => planPanel(p),
  arsenal: () => arsenal(p),
  journal: () => journal(p, button),
  base: () => `<div class="row"><h3>Réserve</h3>${balance(p.credits)}</div>
    ${battleJournal(p.battle)}
    ${returnBoard(p.witness)}
    ${p.admissions || p.abandoned ? `<article class="recording"><small>SAINT-ROCH  /  ASTER 07</small><p>${p.admissions} admissions · ${p.abandoned} transferts interrompus</p>${wardBoard(p)}${p.carePack ? '<p>La garde vous offre un soin pour la prochaine sortie solo standard.</p>' : ''}</article>` : ''}
    ${visiting() ? button('resume', 'Continuer la visite', 'primary') : button('visit', 'Explorer le refuge  ' + icon('ChevronsRight'), 'primary')}
    <div class="stats">${stat('Sorties', p.games)}${stat('Extractions', p.evacs)}${stat('Victoires', p.wins)}${stat('Éliminations', p.infected + p.rivals)}</div>
    ${button('journal', icon('NotebookText') + ' Carrières, quartiers et insignes')}
    ${button('watchInfo', icon('ShieldHalf') + ' Veille de nuit')}
    ${button('drillInfo', 'École d’esquive · 8 familles')}
    ${button('recruit', icon('Users') + ' Missions de recrutement')}
    ${button('construction', icon('Hammer') + ' Développer le refuge · ' + p.base.power + ' / 3')}
    ${button('channels', icon('Users') + ' Réseau d’urgence · ' + p.reports + ' / 7')}
    ${button('archives', icon('Radio') + ' Archives NEX-13 · ' + Math.min(reports.length, p.archives) + ' / ' + reports.length)}
    ${['hardcore', 'zero', 'infected', 'coop'].includes(p.mode) ? '<p>Dans ce mode, le lot et les renforts achetés restent au refuge.</p>' : ''}
    <h3>Équipement de départ</h3><p>${weapons[p.weapon].name} · ${loadout(p).armor} d’armure · ${loadout(p).medkits} soins · ${blades[p.blade].name}${issued(p.mode) ? ' · ' + grenades[p.grenade].name + ' × ' + issued(p.mode) : ''}</p>
    ${Object.entries(upgrades)
      .map(
        ([id, [name, desc, cost]]) =>
          `<div class="row"><div><b>${name}</b><p>${desc}</p></div>${button('buy-' + id, p[id] ? 'Équipé' : balance(cost), 'secondary', p[id] || p.credits < cost || (id === 'insurance' && !p.kit && !p.vest))}</div>`,
      )
      .join('')}
    <small>Chaque renfort sert pour une sortie.</small><h3>Entrepôt</h3>${inventory(store.stash)}
    <p>Lot disponible pour une sortie · ${describe(prepareLoadout(store.stash).raid.bag)}</p>
    ${button('equip', equipped ? 'Laisser le lot au refuge' : 'Emporter ce lot', 'secondary', empty(store.stash) || ['hardcore', 'zero', 'infected', 'coop'].includes(p.mode))}`,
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
    setting('diegetic', 'Instruments embarqués · interface diégétique') +
    `<small>${keyName(settings.keys.inspect)} déplie le GPS. Sur le terminal ouvert, ${keyName(settings.keys.use)} change de balise. Maintenez ${keyName(settings.keys.listen)} pour la suivre au son. Un clic grave indique l’arrière. ${keyName(settings.keys.leanLeft)} et ${keyName(settings.keys.leanRight)} pour se pencher. ${keyName(settings.keys.crouch)} permet d’avancer accroupi. Le sprint et le saut vous relèvent.</small>` +
    slider('volume', 'Volume général') +
    slider('effects', 'Effets et alertes') +
    slider('speech', 'Voix de l’escouade') +
    slider('ambience', 'Ambiance et météo') +
    setting('spatial', 'Audio 3D au casque') +
    setting('captions', 'Sous-titres directionnels') +
    `<label class="row">Couleurs tactiques<select data-setting="palette">${[
      ['default', 'Standard'],
      ['protan', 'Protanopie'],
      ['deutan', 'Deutéranopie'],
      ['tritan', 'Tritanopie'],
    ]
      .map(
        ([id, name]) => `<option value="${id}" ${settings.palette === id ? 'selected' : ''}>${name}</option>`,
      )
      .join('')}</select></label>` +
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
    setting('diagnostics', 'Afficher les performances') +
    setting('third', 'Vue à la troisième personne') +
    setting('volumetric', 'Brouillard volumétrique · Haute et Auto GPU') +
    setting('motion', 'Balancement de caméra') +
    setting('gore', 'Démembrements et projections de sang') +
    setting('largeText', 'Grands caractères sur le terminal') +
    setting('flashes', 'Éclairs et flash lumineux au tir') +
    setting('tracers', 'Projectiles visibles en vol') +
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
        'Map',
        'Last Republic · Paris',
        'Prenez le récepteur J au kiosque de l’horloge. O reste exposé. Pour E, actionnez D. Les passages U permettent de rejoindre le quai B. Tenez huit secondes autour de la vedette.',
      ],
      [
        'Plane',
        'Saut HALO',
        'Choisissez HALO dans Mode de jeu puis réglez votre secours. Déplacez-vous pour passer le survol. En chute libre, sprintez pour piquer ou ouvrez le parachute avec la touche de saut. Levez les yeux pour vérifier les suspentes. Visez pour freiner sous voile.',
      ],
      [
        'Plane',
        'Vol contaminé',
        'NEX-13 a atteint la soute. Abattez l’infecté et foncez vers la rampe ouverte. Sautez au signal ou attendez le largage automatique. Dirigez votre parachute pour choisir votre arrivée.',
      ],
      [
        'Plane',
        'Vol civil ML 218',
        `Dans Mode de jeu, choisissez Vol civil pour le solo. Libérez les passagers avec ${keyName(settings.keys.use)}. Chaque évacuation ajoute 35 crédits à votre butin. Débloquez la porte 2 ou rejoignez la porte 1 toujours ouverte à l’avant. Sautez avec ${keyName(settings.keys.jump)}. Le parachute de secours se déclenche à 38 secondes.`,
      ],
      [
        'Plane',
        'Vol humanitaire Aster 07',
        `Avec ${keyName(settings.keys.use)}, détachez les blessés ou larguez les colis. Restez à portée jusqu’au signal. Deux blessés évacués donnent un soin. Cherchez les colis au sol après le saut. Consultez le plan de cabine avec ${keyName(settings.keys.map)}.`,
      ],
      [
        'Package',
        'Fouiller Massilia',
        'Interagissez pour prendre le maximum. Ouvrez le sac à portée de caisse pour choisir les quantités, prendre les crédits ou déposer du matériel. Une trousse restaure la santé et freine l’infection. Consultez le sac pour voir les ressources trouvées. La mort vous fait perdre le butin.',
      ],
      [
        'Biohazard',
        'Survivre à la horde',
        'En visée, le FA-47 perce les vitres, le bois léger et les rideaux métalliques. Les tirs attirent les infectés. Deux pièces du sac permettent de lancer un leurre sonore. Pendant six secondes, les infectés proches se détournent, sauf ceux déjà au contact.',
      ],
      [
        'Bomb',
        'Armes blanches et grenades',
        'L’armurerie propose neuf armes de contact et cinq engins. Un couteau reste discret et frappe fort dans le dos. Une masse repousse et s’entend. La fumée coupe le regard des infectés sans les blesser. Les éclats d’une grenade s’arrêtent aux murs et vous touchent aussi. Certaines caisses de munitions rendent un engin.',
      ],
      [
        'Hammer',
        'Camouflage et fatigue',
        'Visez sans bouger pendant deux secondes pour vous camoufler. La pluie et les abris accentuent cet effet. La fatigue déstabilise le tir. Une ration ou du repos la réduit. Les flèches rouges de la carte annoncent les migrations.',
      ],
      [
        'Radio',
        'Convoi et hydravion',
        'Au repère C, le convoi s’arrête vingt secondes par minute. Pour décoller en hydravion, prenez le kit K, réparez la coque au point A puis défendez le quai.',
      ],
      [
        'Hammer',
        'Siège de Massilia',
        'Tenez une minute puis évacuez. Depuis le sac ou avec X, dépensez 3 pièces pour bloquer une rue. Tirez sur un baril à distance. Le verre et le bois cèdent aussi sous les impacts.',
      ],
      [
        'Map',
        'Sur la route',
        'Le V de la carte signale un véhicule. En équipe, changez de place à l’arrêt avec la touche Sauter. Interagir pour monter, avancer pour accélérer, reculer pour freiner puis passer la marche arrière. Clic droit ou tir pour freiner. Recharger répare la coque et Frapper complète le réservoir à l’arrêt. Chaque service coûte 2 pièces sauf intervention de l’atelier.',
      ],
      [
        'Radio',
        'Hautes-Terres',
        'En solo ou en escouade, rejoignez la même porte de l’A7 au sud ou à l’est du port. Arrêtez le véhicule ou passez à pied. Réglez une radio parmi les quatre marquées par un losange. Les hélicoptères peuvent ensuite atteindre le toit de Bellevue et la piste du fort.',
      ],
      [
        'Radio',
        'Métro M2',
        'Utilisez l’ascenseur M, rétablissez les pompes au centre et appelez la rame à Saint-Roch. En équipe, regroupez-vous pour l’ascenseur. Montez à bord et défendez la rame pendant huit secondes. Interagissez à la jonction des voitures pour changer de wagon.',
      ],
      [
        'Radio',
        'Dernière consigne',
        'Transmettez la boîte noire comme dans Signal perdu. Tenez le sas S des douanes puis descendez. Alimentez le laboratoire L au groupe G, emportez le dossier et rejoignez X. Si les portes se ferment, prenez la galerie Y.',
      ],
      [
        'Map',
        'White Death',
        'Retrouvez Noor à l’infirmerie N et le registre à l’observatoire R. Restez près des braseros pour vous réchauffer. F permet d’utiliser la télécabine T. L’héliport H fonctionne même sans ce détour. Relevez Noor avec la touche Interagir.',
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
    `<canvas id="tactical" width="720" height="720"></canvas><p>${game?.manhattan ? 'R indique un coursier. Rapportez son pli au poste de même lettre. A dispensaire, B immeuble, C station. Récupérez A et B. Rejoignez X dans la rue ou Y au fond de la station. Les issues 1 et 2 ramènent à la rue. Après sauvetage sur invitation, les accès 3 (A) et 4 (B) empruntent les issues de la précédente équipe.' : game?.tokyo || (!game && p.mode === 'tokyo') ? 'Interphone I puis diesel G ou fusible F et sous-station B. Orientez l’aiguillage A. En cas de panne, réarmez L. Montez au feu vert X. À bord, verrou D puis R vers le refuge ou S vers le triage. En équipe, rejoignez X à pied, votez chacun en rame. Égalité en faveur du refuge. Réunissez-vous en Y. Suivez la balise de quartier. Les détours C et M apportent soins ou munitions. Tenez Z pendant huit secondes.' : game?.earth || (!game && p.mode === 'earth') ? ((game?.earth?.id ?? p.sector) === 'utrecht' ? 'T0 puis E au vélo. Avancez pour pédaler, reculez pour freiner, sautez pour garer. ' : (game?.earth?.id ?? p.sector) === 'monaco' ? 'Les courbes indiquent le dénivelé. Cherchez les escaliers entre les rues. ' : '') + 'Deux postes requis. A donne deux soins, B réduit les renforts, C attire les infectés. Maintenez X pendant huit secondes. © OpenStreetMap contributors · ODbL 1.0 · openstreetmap.org/copyright' : game?.paris || (!game && p.mode === 'paris') ? 'P et S conduisent à la Seine. Au nord, activez R puis rejoignez N ou revenez vers B. J signale le récepteur de Jules. Recalez O ou alimentez E avec D. U indique les souterrains et L le standard d’écoute. B indique la vedette.' : game?.alps || (!game && p.mode === 'alps') ? 'N indique Noor, R le registre. F alimente la télécabine T. H reste accessible. Les braseros + vous réchauffent.' : game?.phase === 'bunker' ? 'G alimente le laboratoire L. Fouillez les archives P en chemin. Avec le dossier, rejoignez X avant la fermeture ou empruntez le déversoir Y. Évitez les zones rayées sous les dalles fissurées.' : game?.duel?.ferry ? 'VEDETTE signale le ponton au nord. Interagissez pour réserver une place. Une sortie du quai, une coupure ou une mise à terre libère la place. Seuls les occupants confirmés au départ gardent leur sac.' : game?.sos?.team && game.sos.phase !== 'saved' && game.phase === 'ground' ? 'SOS signale le patient d’Aster puis le hall de Saint-Roch. La commande de portage permet de soulever le blessé, de déployer le brancard à deux et de charger ou décharger à l’arrière d’une ambulance arrêtée. Un accompagnant reste au hall pendant cinq secondes.' : game?.duel ? 'POSTE indique le carrefour. Il faut 35 points pour gagner.' : game?.flight ? (game.flight.aid ? 'Approchez des lits et des colis. Lancez l’action et restez à côté jusqu’à la fin du décompte. Les triangles signalent les sorties ouvertes.' : 'Repérez les sorties 1 et 2, libérez les passagers et évitez les foyers NEX-13. Les triangles indiquent les issues utilisables.') : game?.phase === 'heights' ? 'Fouillez le hameau, la ferme et le poste militaire. Les triangles signalent les escaliers et H les points d’évacuation. À Bellevue, ! signale la façade à ouvrir. Le treuil T remplace les marches détruites. Le port reste accessible aux portes de l’A7.' : game?.phase === 'metro' ? 'P donne accès à la bande du vol 07 après les trois archives. Rétablissez le courant au poste central et rejoignez Saint-Roch. F indique le frein d’urgence. Tenez la visée pendant le freinage pour éviter le choc.' : p.mode === 'factions' ? 'Prenez le poste central avec les Remnants ou éliminez Black Meridian.' : p.mode === 'infected' ? 'Rejoignez la horde et traquez les sept survivants.' : p.mode === 'royale' ? 'Évacuation verrouillée. Restez le dernier en vie.' : 'H en vert indique une piste pour l’hélicoptère. B en bleu indique le bateau. Le losange ambre indique l’épave ou le relais. Le S marque le sas des douanes quand il est accessible. V signale un véhicule et M une entrée du métro. R indique la radio du poste partagé. D signale votre ancien personnage infecté ou son sac. F signale le fourgon abandonné à fouiller, C désigne le convoi, A l’hydravion et K son kit de réparation. SOS indique le contact ou sa destination. Sur la rocade extérieure, choisissez au poste O, E ou S entre dépôt, éclairage et soins. Deux lignes sont nécessaires au Dépôt Sud. En atelier, diagnostiquez au repère 1 de votre secteur puis apportez deux pièces au repère 2. Branchez le kit au repère + ou réparez un véhicule à l’arrêt avec la commande de rechargement. Les traits rouges sur les ateliers marquent les portes fermées. En solo, le V près du bateau permet de piloter la vedette vers la balise orange quand elle apparaît. Sur l’A7, rassemblez l’équipe sur la même porte. Freinez puis interagissez pour traverser en véhicule.'}</p>`,
  pause: () =>
    (game.net ? '<p>La partie continue en ligne.</p>' : '') +
    button('resume', 'Reprendre', 'primary') +
    (game.net?.voiceControls
      ? '<details id="voicePanel"><summary>Voix et coéquipiers</summary><div id="voiceMembers"></div></details>'
      : '') +
    (game.turned
      ? ''
      : visiting()
        ? game.net
          ? ''
          : game.drill
            ? button('drillResult', 'Terminer la séance')
            : (game.watch
                ? ''
                : button('workshop', 'Atelier d’armes') +
                  button('range', 'Nouvelle série au stand') +
                  button('drillInfo', 'École d’esquive')) +
              button('deploy', 'Se déployer') +
              button('base', 'Entrepôt')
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
      ${game.duel?.ferry ? `<h3>Dernière vedette · ${game.duel.team}</h3><p>${game.duel.departed.length} à bord sur ${game.duel.capacity} places. ${game.outcome === 'extracted' ? 'Votre place est confirmée.' : 'Vous restez à quai.'}</p>` : game.duel ? `<h3>${game.duel.team} · ${Math.floor(game.duel.blue)} / ${Math.floor(game.duel.red)} points</h3>` : ''}
      ${flightResult(game.flightReport, game.halo && game.player.descent)}
      ${game.post ? '<p>' + postText(game.post) + (game.post.status === 'safe' ? ' · Radio sécurisée' : '') + '</p>' : ''}
      ${p.memory ? `<p>Dead Identity · ${p.memory.survived ?? 0} s de survie. Repérez D sur la carte lors de votre prochaine sortie classique. Les points dorés retracent vos derniers pas au port. Éliminez votre double infecté et rapportez son sac.</p>` : ''}
      ${asterReport(game)}
      ${!game.sos?.transfer && game.sos?.phase === 'saved' && game.outcome === 'extracted' ? `<article class="recording"><small>${channels[game.sos.index].faction}</small><h3>${channels[game.sos.index].title}</h3><p>${channels[game.sos.index].report}</p></article>` : ''}
      ${result.progress?.map((text) => `<p>${text}</p>`).join('') ?? ''}
      ${game.earth ? `<p>${earthCities[game.earth.id].city} · ${game.earth.recovered.join(' / ') || 'Aucun poste'} · Réseau ${p.network}/4 · Plis remis ${p.dispatches.length}/12</p>` : ''}
      ${game.mode === 'endless' ? `<p>Record au port · Vague ${p.bestWave}</p>` : ''}
      ${result.recovered ? `<p>Assurance · ${result.recovered} de retour au refuge</p>` : ''}
      ${result.hire ? '<p>' + result.hire + ' a rejoint le refuge.</p>' : ''}
      ${result.archive ? `<article class="recording"><small>${result.archive.faction} · ${result.archive.time}</small><h3>${result.archive.title}</h3><p>${result.archive.text}</p></article>` : ''}
      <div class="row">Prime de mission ${balance(result.bonus)}</div><div class="row"><h3>Réserve du refuge</h3>${balance(p.credits)}</div>
      ${button('deploy', 'Rejouer', 'primary')}${button('home', 'Retour au menu')}`
  },
}
function open(name) {
  if (page !== name) panel.scrollTop = 0
  page = name
  panel.classList.toggle('field-kit', !!game && settings.diegetic && ['map', 'bag'].includes(name))
  const titles = { victory: 'Dernier survivant', dead: 'Mort en mission', extracted: 'Extraction réussie' }
  show(
    page === 'result'
      ? game.duel?.ferry
        ? game.outcome === 'extracted'
          ? 'À bord de la vedette'
          : 'Resté à quai'
        : game.duel
          ? game.outcome === 'victory'
            ? 'Poste sécurisé'
            : game.duel.winner === 0
              ? 'Égalité'
              : 'Poste perdu'
          : game.turned
            ? game.outcome === 'victory'
              ? 'Le port est tombé'
              : 'Chasse terminée'
            : titles[game.outcome]
      : names[page],
    pages[name](),
    page === 'pause' ? 'resume' : 'close',
    page === 'result' ? modes[p.mode][0] : 'Opération Massilia',
  )
  if (name === 'bag') {
    attachManifest(
      $('#loot-tray'),
      game,
      (order) => {
        resume()
        engine.controls.press.salvage = order
      },
      settings.motion,
    )
    if (engine.quick === 'bag') engine.packWatch?.($('#pack-live'))
  }
  if (name === 'atlas') attachGlobe(p)
  if (name === 'market') marketPanel($('#market'), accessKey)
  if (name === 'workshop') inspectWeapon(p)
  if (name === 'squad' && invited) {
    $('#teamCode').value = invite.slice(0, 6)
    const n = invite.slice(6)
    if (![...$('#teamSize').options].some((option) => option.value === n))
      $('#teamSize').add(new Option('Reprise PvP · ' + n, n))
    $('#teamSize').value = n
    if (locked) showPost($('#postPanel'))
  }
  if (name === 'pause' && $('#voiceMembers')) game.net.voiceControls($('#voiceMembers'))
  if (name === 'squad') {
    if ($('#teamVoice'))
      $('#teamVoice').onchange = () => {
        $('#voiceModeRow').hidden = !$('#teamVoice').checked
      }
    const size = $('#teamSize'),
      format = $('#teamFormat')
    const update = () => {
      if (size.value === '3') format.value = 'coop'
      const large = Number(size.value) > 8
      if (large) format.value = 'ferry'
      else if (Number(size.value) > 4 && format.value === 'coop') format.value = 'duel'
      format.options[0].disabled = Number(size.value) > 4
      format.disabled = size.value === '3' || large
      const duel = format.value !== 'coop'
      $('#voteFlight').hidden = $('#voteOperation').hidden = duel
      if ($('#teamVisit')) $('#teamVisit').parentElement.hidden = duel
      if ($('#postPanel')) $('#postPanel').hidden = duel
      $('#formatHelp').textContent =
        format.value === 'ferry'
          ? 'Deux cargos, deux camps. Rejoignez l’embarcadère au nord. Interagissez pour réserver votre place et tenez 16 s. Quitter la zone ou tomber libère la place. Au-delà de huit joueurs, le format reste expérimental.'
          : duel
            ? 'Même format sur tous les postes. Camps alternés par ordre d’arrivée. Cargo puis combat à pied. Tenez le carrefour 35 points, +3 par adversaire à terre. Vos objets restent au refuge.'
            : 'Le vol et la destination sont élus séparément. En cas d’égalité, le premier vote concerné l’emporte. Avec Aster 07 et le port, transportez les deux premiers patients évacués jusqu’à Saint-Roch.'
    }
    size.onchange = format.onchange = update
    update()
  }
  if (name === 'result' && game.receipt) {
    const el = document.createElement('small')
    el.textContent = 'Reçu de sortie · ' + game.receipt
    panel.querySelector('.panel-body').append(el)
  }
  if (name === 'result' && game.serviceRecord) {
    const el = document.createElement('p')
    el.textContent = game.serviceRecord
    panel.querySelector('.panel-body').append(el)
  }
  if (name === 'licenses') $('#licenses').textContent = __LICENSES__
  if (name === 'map') {
    const canvas = $('#tactical')
    const redraw = () =>
      drawMap(canvas.getContext('2d'), game, p.mode, 720, false, settings.palette, p.sector)
    redraw()
    bindChart(canvas, game, engine, redraw, (beacon) => {
      resume()
      engine.controls.press.beacon = beacon
    })
  }
}
function close() {
  waitingKey = null
  if (page === 'waiting') {
    connection?.close()
    connection = null
  }
  if (page === 'watchResult') {
    return action('endwatch')
  }
  if (page === 'drillResult') return action('endpractice')
  if (page === 'drillInfo' && !visiting()) return open('base')
  if (['journal', 'archives', 'channels', 'construction', 'watchInfo', 'recruit'].includes(page))
    return open('base')
  if (page === 'plans') return open('workshop')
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
  connection?.close()
  connection = null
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
  saveTrail(game)
  engine.pause()
  connection?.muteMic()
  engine.quick = visiting() || game.turned ? null : request
  sound.stop()
  open(engine.quick || 'pause')
}
function resume() {
  if (game?.drill && page === 'drillResult') leaveDrill(game)
  panel.close()
  page = null
  sound.unlock()
  if (visiting() && !game.net && !game.watch && !game.drill && equipRange(game, p)) {
    engine.start(game, engine.controls.torch)
  } else engine.resume()
}
function finish() {
  if (!game || game.recorded) return
  clearTrail(game)
  connection?.close()
  connection = null
  engine.pause()
  sound.stop()
  result = {
    ...record(p, game),
    hire: earnHire(p.base, game),
    ...(game.player.locker
      ? {
          items: describe(game.raid.bag),
          notice:
            game.outcome === 'extracted'
              ? 'Butin déposé dans le casier de cet hôte.'
              : 'Le lot emporté est perdu.',
        }
      : store.settle(game.raid, game.outcome)),
  }
  save()
  open('result')
}
function station(name) {
  if (name === 'watchResult' && game.watch?.life) {
    p.watches++
    save()
  }
  if (name === 'home') return home()
  if (name === 'deploy') return deploy()
  engine.pause()
  sound.stop()
  open(name)
}
async function deploy(visit = false, matchmaking = null, watch = false, resuming = false, exercise = null) {
  if (!$('#loading').hidden) return
  if (!visit && p.mode === 'coop' && !matchmaking) {
    home()
    return open('squad')
  }
  panel.close()
  $('#loading').hidden = false
  sound.unlock()
  try {
    if (!visit && (matchmaking || p.mode === 'paris')) await (await import('./paris-art.mjs')).prepareParis()
    if (!visit && (matchmaking || p.mode === 'bunker'))
      await (await import('./bunker-decor.mjs')).prepareVault()
    if (!visit && (matchmaking || p.mode === 'alps')) await (await import('./alps-art.mjs')).prepareAlps()
    if (!visit && (matchmaking || p.flight === 'aid')) {
      const { prepareMedevac } = await import('./flight-aid-art.mjs')
      await prepareMedevac()
    }
    if (!engine) {
      const { GameClient } = await import('./client.mjs')
      const { preparePort } = await import('./port-media.mjs')
      const { prepareWreck } = await import('./crash-art.mjs')
      const { prepareFleet } = await import('./fleet-art.mjs')
      const { prepareAnnex } = await import('./hangar-art.mjs')
      const { preparePost } = await import('./outpost-art.mjs')
      const { prepareMetro } = await import('./metro-art.mjs')
      await Promise.all([
        preparePort(),
        prepareWreck(),
        prepareFleet(),
        prepareMetro(),
        preparePost(),
        prepareAnnex(),
      ])
      engine = new GameClient(settings, sound, pause, finish, station)
    }
    if (matchmaking) {
      open('waiting')
      connection = joinSquad(
        matchmaking,
        ({ count, size, code, operation }) => {
          const destination = {
            port: 'Massilia',
            bunker: 'Douanes',
            alps: 'Alpes',
            paris: 'Paris',
            nyc: 'Manhattan',
            monaco: 'Port Hercule',
            tokyo: 'Tokyo',
          }[operation]
          if (page === 'waiting')
            $('#teamStatus').textContent =
              (code ? 'Salon ' + code : 'Recherche automatique') +
              ' · ' +
              count +
              ' / ' +
              size +
              ' joueurs · ' +
              (destination && !matchmaking.assault ? destination + ' · ' : '') +
              'En attente…'
        },
        (state) => {
          try {
            panel.close()
            page = null
            game = state
            $('#mission').hidden = false
            $('#mission').classList.toggle('visiting', game.phase === 'refuge')
            $('#lobby').hidden = true
            engine.start(game)
            if (game.phase !== 'refuge') commitEquipment(p, game)
            save()
          } catch (err) {
            console.error(err)
            home()
            open('failure')
          }
        },
        () => {
          home()
          open('offline')
        },
        finish,
        sound,
      )
      return
    }
    const withdrawal =
      !resuming && !visit && equipped && !['hardcore', 'infected', 'zero'].includes(p.mode)
        ? store.prepareWithdrawal()
        : null
    game = visit
      ? (await import('./refuge.mjs')).createVisit(watch ? null : p)
      : createGame({
          ...loadout(p),
          halo: p.halo,
          autoDeploy: settings.autoDeploy,
          cinema: p.halo && settings.motion,
          hooks: fieldHooks(p.base,p.battle),
          raid: withdrawal?.raid,
          actorBudget: p.mode === 'siege' && engine.economyMode() ? 48 : undefined,
        })
    if (resuming && !resumeTrails(game)) {
      home()
      toast('Reprise terrestre indisponible')
      return
    }
    if (visit) {
      game.base = p.base
      if (watch) game.returnLog = p.witness
      if (watch) startWatch(game)
      else roster(game)
      if (exercise) startDrill(game, exercise, p.dodges, save)
    }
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
    if (!resuming && !visit) {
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
    case 'resumetrail':
      p.mode = 'earth'
      p.sector = 'utrecht'
      deploy(false, null, false, true)
      break
    case 'range':
    case 'visit':
      deploy(true)
      break
    case 'practice':
      if (!isExercise(v)) break
      if (!visiting()) deploy(true, null, false, false, v)
      else if (startDrill(game, v, p.dodges, save)) {
        page = null
        resume()
      }
      break
    case 'practiceMenu':
    case 'endpractice':
      leaveDrill(game)
      if (a === 'practiceMenu') open('drillInfo')
      else resume()
      break
    case 'defend':
      deploy(true, null, true)
      break
    case 'endwatch':
      game.watch = null
      roster(game)
      resume()
      break
    case 'request':
      if (Object.hasOwn(staff, v) && p.base[staff[v][1]] && !p.base.hires.includes(v)) {
        p.base.request = v
        save()
      }
      open('recruit')
      break
    case 'parcel':
      if (page === 'dialogue' && reserveParcel(game, Number(v))) {
        const saved = save()
        resume()
        if (saved) toast('SEC-13 · Réserve prête pour le prochain départ classique')
      }
      break
    case 'guard':
      assign(p, v)
      save()
      resume()
      break
    case 'buildbase':
      buildBase(p, v)
      save()
      open('construction')
      break
    case 'duty':
      assign(p, v)
      if (visiting()) roster(game)
      save()
      open('construction')
      break
    case 'join': {
      const code = $('#teamCode').value.trim().toUpperCase()
      if (!/^([A-Z0-9]{4,10})?$/.test(code)) return toast('Utilisez 4 à 10 lettres ou chiffres')
      deploy(false, {
        size: Number($('#teamSize').value),
        assault: $('#teamFormat').value !== 'coop',
        ferry: $('#teamFormat').value === 'ferry',
        flight: $('#teamFlight').value,
        operation: $('#teamOperation').value,
        halo: $('#teamJump').value === 'halo',
        autoDeploy: settings.autoDeploy,
        cinema: settings.motion,
        mods: p.mods,
        code,
        weapon: p.weapon,
        blade: p.blade,
        grenade: p.grenade,
        key: locked || undefined,
        vote: $('#postVote')?.value,
        voice: !!$('#teamVoice')?.checked,
        listenOnly: $('#teamVoiceMode')?.value !== 'talk',
        visit: !!$('#teamVisit')?.checked,
        locker: $('#locker')?.value,
      })
      break
    }
    case 'carry':
    case 'build':
    case 'tablet':
    case 'antidote':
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
      if (game.phase === 'plane' && !game.net) recordFlight(game, true)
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
    case 'jumpstyle':
      p.halo = v === 'halo'
      save()
      open('modes')
      break
    case 'flight':
      if (!Object.hasOwn(flights, v)) break
      p.flight = v
      save()
      open('modes')
      break
    case 'channel':
      if (channels[Number(v)]) p.channel = Number(v)
      p.mode = 'rescue'
      save()
      home()
      toast(channels[p.channel].name + ' · Opération prête')
      break
    case 'sector':
      p.sector = site(v)
      p.mode = 'earth'
      save()
      close()
      break
    case 'mode':
      if (v === 'earth') return open('atlas')
      if (v === 'rescue') return open('channels')
      p.mode = v
      save()
      close()
      break
    case 'plan': {
      if (page !== 'plans' || !/^(load|save|rename|remove)[012]$/.test(v)) break
      const slot = Number(v.at(-1)),
        task = v.slice(0, -1)
      const input = $('#plan-' + slot)
      if (!changePlan(p, slot, task, input.value)) {
        $('#plan-result').textContent = 'Saisissez un nom différent pour chaque configuration.'
        input.focus()
        break
      }
      const saved = save()
      open('plans')
      $('#plan-result').textContent = saved
        ? {
            load: 'Configuration équipée. Essayez-la au stand ou retournez à l’atelier.',
            save: 'Configuration enregistrée.',
            rename: 'Nom modifié. Les pièces enregistrées sont conservées.',
            remove: 'Configuration supprimée. L’arme équipée reste inchangée.',
          }[task]
        : store.warning || 'Stockage indisponible. Modification valable pour cette session.'
      if (['rename', 'save'].includes(task)) $('#plan-' + slot).focus({ preventScroll: true })
      break
    }
    case 'mod':
      modAction(p, v)
      save()
      open('workshop')
      break
    case 'rack':
      browseFamily(v)
      open('arsenal')
      break
    case 'blade':
      p.blade = issueBlade(v)
      save()
      open('arsenal')
      break
    case 'throw':
      p.grenade = readGrenade(v)
      save()
      open('arsenal')
      break
    case 'gun':
      p.weapon = issueGun(v)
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
  if (page === 'plans' && e.target.matches?.('input')) {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      const i = Number(e.target.id.at(-1))
      action('plan-' + (p.plans?.[p.weapon]?.[i] ? 'rename' : 'save') + i)
    }
    return
  }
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
  settings[k] = k === 'autoDeploy'
    ? rescueHeight(Number(el.value))
    : el.type === 'range' ? Number(el.value) : el.type === 'checkbox' ? el.checked : el.value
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
if (invited) {
  p.mode = 'coop'
  refresh()
  open('squad')
}
