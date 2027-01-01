import { cities, world, site } from './earth-space.mjs'
import { trailSummary } from './earth-save.mjs'
import extension from './art/earth-west.json' with { type: 'json' }
import relief from './art/earth-relief.json' with { type: 'json' }
import archive from './art/earth.json' with { type: 'json' }
import land from './art/land.json' with { type: 'json' }
import './earth.css'

export function globeMenu(profile) {
  const prior = trailSummary()
  return `<section class="atlas"><figure><canvas id="globe" width="640" height="510" tabindex="0" aria-label="Globe terrestre. Glissez ou utilisez les flèches pour le faire tourner."></canvas>
  <figcaption>WGS 84 <span>RÉSEAU / ${profile.uplinks.length} SUR 4</span></figcaption><div id="geo-fix"></div></figure>
  <div class="atlas-list"><small>TERRE  /  SECTEURS HORS LIGNE</small>
  <div id="geo-list">${Object.entries(cities)
    .map(
      ([id, c], i) =>
        `<button data-geo="${id}" aria-pressed="false"><span>0${i + 1}</span><b>${c.city}<small>${c.place}</small></b><em>${id === 'utrecht' ? '5,2 km' : profile.uplinks.includes(id) ? 'RELIÉ' : c.extent * 2 + ' m'}</em></button>`,
    )
    .join('')}</div>
  <label class="row earth-time"><span>Départ au crépuscule</span><input type="checkbox" data-setting="earthNight" ${profile.settings?.earthNight !== false ? 'checked' : ''}></label>
  <small>R · Coursiers à pied   /   ${profile.dispatches?.length ?? 0} PLIS SUR 12</small>
  <p id="geo-desc">Activez deux postes sur trois puis rejoignez X.</p>
  ${prior !== undefined ? ' <button class="geo-resume" data-action="resumetrail">Reprendre Utrecht · ' + prior + ' m parcourus</button>' : ''}
  <button class="primary" data-action="sector-${profile.sector}"></button>
  </div></section><div class="geo-credit">Rues et emprises © OpenStreetMap contributors · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">ODbL 1.0</a> · <button type="button" id="database">Données de la carte (.json)</button><br>Globe Natural Earth · Earth Centralisations · ${archive.sdk.slice(0, 7)} · Relief SRTM NASA/NGA · Habillage fictif</div>`
}
let pixels
function coastline() {
  if (pixels) return pixels
  const chart = document.createElement('canvas')
  chart.width = 2048
  chart.height = 1024
  const ctx = chart.getContext('2d')
  for (const ring of land) {
    ctx.beginPath()
    for (const [lon, lat] of ring) ctx.lineTo(((lon + 180) * 2048) / 360, ((90 - lat) * 1024) / 180)
    ctx.closePath()
    ctx.fill()
  }
  pixels = ctx.getImageData(0, 0, 2048, 1024).data
  return pixels
}
const rad = Math.PI / 180
export function attachGlobe(p) {
  document.querySelector('#database').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ ...archive, extension, relief })], { type: 'application/json' }),
    )
    a.download = 'Massilia-OSM-ODbL-1.0.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  const canvas = document.querySelector('#globe'),
    ctx = canvas.getContext('2d')
  const mask = coastline(),
    radius = 220,
    centre = 320,
    top = 255
  const disc = ctx.createImageData(radius * 2, radius * 2)
  let id,
    phi,
    lambda,
    drag,
    pins = []
  const actions = document.querySelectorAll('[data-geo]')
  function draw() {
    const a = Math.sin(phi),
      b = Math.cos(phi)
    ctx.clearRect(0, 0, 640, 510)
    const glow = ctx.createRadialGradient(320, 255, 194, 320, 255, 267)
    glow.addColorStop(0, '#52bcd99a')
    glow.addColorStop(1, '#52bcd900')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 640, 510)
    const data = disc.data
    for (let i = 0; i < radius * 2; i++)
      for (let j = 0; j < radius * 2; j++) {
        const u = (j - radius) / radius,
          v = (radius - i) / radius,
          d = 1 - u * u - v * v
        const k = (i * radius * 2 + j) * 4
        if (d < 0) {
          data[k] = 8
          data[k + 1] = 20
          data[k + 2] = 25
          data[k + 3] = 255
          continue
        }
        const z = Math.sqrt(d),
          lat = Math.asin(v * b + z * a) / rad
        const lon = (Math.atan2(u, z * b - v * a) / rad + lambda / rad + 5400) % 360
        const n =
          (Math.min(1023, Math.floor(((90 - lat) * 1024) / 180)) * 2048 +
            Math.floor((((lon + 180) % 360) * 2048) / 360)) *
          4
        const earth = mask[n + 3] > 100
        const light = Math.max(0.08, 0.51 * z + 0.61 * v - 0.62 * u + 0.4)
        const glow = (1 - z) ** 3
        const lines = Math.abs(lat % 15) < 0.23 || Math.abs(lon % 15) < 0.25 ? 19 : 0
        const shade = lines + 4 * Math.sin(i * j) + light * (earth ? 74 : 13)
        data[k] = 7 + shade + glow * 31
        data[k + 1] = 17 + shade + (earth ? 41 : 23) * light + glow * 112
        data[k + 2] = 22 + shade + (earth ? 27 : 36) * light + glow * 162
        data[k + 3] = 255
      }
    const off = document.createElement('canvas')
    off.width = off.height = radius * 2
    off.getContext('2d').putImageData(disc, 0, 0)
    ctx.save()
    ctx.beginPath()
    ctx.arc(centre, top, radius, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(off, centre - radius, top - radius)
    ctx.restore()
    ctx.strokeStyle = '#a5d7e38c'
    ctx.stroke()
    pins = []
    for (const [key, c] of Object.entries(cities)) {
      const q = c.ecef,
        l = c.lon * rad - lambda
      const y = q.z / world.radiusMeters,
        h = Math.hypot(q.x, q.y) / world.radiusMeters
      if (y * a + h * Math.cos(l) * b < 0) continue
      const x = centre + radius * h * Math.sin(l),
        v = top - radius * (y * b - h * Math.cos(l) * a)
      pins.push({ x, y: v, key })
      const active = key === id
      ctx.fillStyle = active ? '#ff7136' : p.uplinks.includes(key) ? '#84ffd2' : '#eee'
      ctx.beginPath()
      ctx.arc(x, v, active ? 6 : 3, 0, Math.PI * 2)
      ctx.fill()
      if (active) {
        ctx.strokeStyle = ctx.fillStyle
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(x, v, 13, 0, Math.PI * 2)
        ctx.stroke()
        const direction = x > 425 ? -1 : 1
        ctx.beginPath()
        ctx.moveTo(x, v)
        ctx.lineTo(x + 31 * direction, v - 38)
        ctx.lineTo(x + 73 * direction, v - 38)
        ctx.stroke()
        ctx.font = 'bold 20px "IBM Plex Mono", monospace'
        ctx.fillStyle = '#ffebd4'
        ctx.textAlign = direction === 1 ? 'left' : 'right'
        ctx.fillText(c.city.toUpperCase(), x + 35 * direction, v - 45)
      }
    }
  }
  function select(key) {
    id = site(key)
    const c = cities[id]
    phi = c.lat * rad
    lambda = c.lon * rad
    for (const e of actions) e.setAttribute('aria-pressed', String(e.dataset.geo === id))
    document.querySelector('#geo-desc').textContent =
      id === 'utrecht'
        ? 'À pied ou à vélo, suivez les flèches orange sur 5,2 km et revenez au vert. T0 ou la sortie ouest lance la traversée et remplace la précédente. Vélo à T0.'
        : id === 'monaco'
          ? 'Deux postes puis X. Escaliers et passage couvert sur les hauteurs de Monte-Carlo. Le relief provient du radar SRTM, les ouvrages de secours sont fictifs.'
          : 'Activez deux postes sur trois puis rejoignez X. Le dispensaire A offre des soins, B coupe la sirène et les archives C attirent les infectés.'
    const button = document.querySelector('.atlas .primary')
    button.dataset.action = 'sector-' + id
    button.textContent = 'Choisir ' + c.city
    document.querySelector('#geo-fix').textContent =
      `${c.lat.toFixed(4)}° N   ${Math.abs(c.lon).toFixed(4)}° ${c.lon < 0 ? 'O' : 'E'}  /  ${Object.keys(c.tiles).length} TUILES`
    draw()
  }
  const rotate = (lon, lat) => {
    lambda = (lambda + lon) % (Math.PI * 2)
    phi = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, phi + lat))
    draw()
  }
  for (const e of actions) e.onclick = () => select(e.dataset.geo)
  canvas.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    rotate({ ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key] || 0, { ArrowUp: 0.2, ArrowDown: -0.2 }[e.key] || 0)
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, moved: 0 }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) }
    if (dx || dy) rotate((-dx * 3) / canvas.clientWidth, (dy * 3) / canvas.clientWidth)
  }
  canvas.onpointercancel = () => {
    drag = null
  }
  canvas.onpointerup = (e) => {
    if (drag && drag.moved < 7) {
      const dist = (t) =>
        Math.hypot(
          (e.offsetX * 640) / canvas.clientWidth - t.x,
          (e.offsetY * 510) / canvas.clientHeight - t.y,
        )
      const near = pins.sort((a, b) => dist(a) - dist(b))[0]
      if (near && dist(near) < 22) select(near.key)
    }
    drag = null
  }
  select(p.sector)
}
