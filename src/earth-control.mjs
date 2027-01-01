// Sample the cubic WGS84 grid produced at bake time. Never reads device location.
function weights(t) {
  const x = t * 3
  return [
    (-(x - 1) * (x - 2) * (x - 3)) / 6,
    (x * (x - 2) * (x - 3)) / 2,
    (-x * (x - 1) * (x - 3)) / 2,
    (x * (x - 1) * (x - 2)) / 6,
  ]
}
export function survey({ grid }, x, z) {
  const u = weights((x - grid.west) / (grid.r - grid.west)),
    v = weights((z + grid.r) / (2 * grid.r))
  let lon = 0,
    lat = 0,
    height = 0
  for (let i = 0; i < 16; i++) {
    const [east, north, h] = grid.nodes[i],
      k = u[i % 4] * v[i >> 2]
    lon += east * k
    lat += north * k
    height += h * k
  }
  return { lon, lat, height }
}
export function localFix(city, lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  let x = (lon - city.lon) / city.scale[0],
    z = (lat - city.lat) / city.scale[1]
  const { west, r } = city.grid
  if (x < west - 10 || x > r + 10 || Math.abs(z) > r + 10) return null
  for (let i = 0; i < 4; i++) {
    const p = survey(city, x, z)
    x += (lon - p.lon) / city.scale[0]
    z += (lat - p.lat) / city.scale[1]
  }
  return x < west - 1e-5 || x > r + 1e-5 || Math.abs(z) > r + 1e-5 ? null : { x, z }
}
export function chartCentre(map, p) {
  return map.stream && p ? Math.max(map.west + map.r, Math.min(0, p.x)) : 0
}
export function chartMark(map, p, u, v) {
  if (![u, v].every((t) => Number.isFinite(t) && t >= 0 && t <= 1)) return null
  const x = chartCentre(map, p) + (2 * u - 1) * map.r,
    z = (2 * v - 1) * map.r
  return map.street(x, z)
}
export function ownMark(g) {
  if (g?.phase !== 'earth' || g.net || g.manhattan) return
  const m = g.earth?.mark,
    b = g.baseSpace
  if (
    m &&
    Number.isFinite(m.x) &&
    Number.isFinite(m.z) &&
    b &&
    m.x >= (b.west ?? -b.r) &&
    m.x <= b.r &&
    Math.abs(m.z) <= b.r
  )
    return m
}
export function bindChart(canvas, g, engine, redraw) {
  if (g?.phase !== 'earth' || g.net || !g.earth || g.manhattan) return
  const b = g.baseSpace
  const tools = document.createElement('div')
  tools.className = 'survey-controls'
  tools.innerHTML =
    '<output aria-live="polite"></output><div><input aria-label="Latitude en degrés" placeholder="Latitude" type="number" step="any"><input aria-label="Longitude en degrés" placeholder="Longitude" type="number" step="any"><button type="button">Viser</button><button type="button">Effacer</button></div>'
  canvas.after(tools)
  const [lat, lon] = tools.querySelectorAll('input'),
    [place, erase] = tools.querySelectorAll('button'),
    status = tools.querySelector('output')
  const sync = () => {
    const m = ownMark(g)
    erase.disabled = !m
    if (!m) {
      status.textContent = 'Touchez une rue ou entrez des coordonnées WGS84 pour la suivre au GPS.'
      lat.value = lon.value = ''
      return
    }
    const point = survey(b.city, m.x, m.z)
    lat.value = point.lat.toFixed(6)
    lon.value = point.lon.toFixed(6)
    const dx = m.x - g.player.x,
      dz = m.z - g.player.z
    const cap = (Math.round((Math.atan2(dx, -dz) * 180) / Math.PI) + 360) % 360
    status.textContent = `G · Rue accessible · ${Math.round(Math.hypot(dx, dz))} m à vol d’oiseau · Cap ${cap}°`
  }
  const set = (point) => {
    g.earth.mark = point
    if (engine?.receiver) engine.receiver.channel = point ? 'G' : 'auto'
    redraw()
    sync()
  }
  const locate = () => {
    const p = lat.value && lon.value && localFix(b.city, lat.valueAsNumber, lon.valueAsNumber)
    if (!p) {
      status.textContent = 'Coordonnées hors du secteur. Le repère actuel est conservé.'
      return
    }
    set(b.street(p.x, p.z))
  }
  for (const field of [lat, lon])
    field.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        locate()
      }
    }
  place.onclick = locate
  erase.onclick = () => set(undefined)
  canvas.style.cursor = 'crosshair'
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect()
    const u = (e.clientX - rect.left) / rect.width,
      v = (e.clientY - rect.top) / rect.height
    if (v * 720 < 35 || (b.stream && v * 720 > 657)) return
    const pin = chartMark(b, g.player, u, v)
    if (pin) set(pin)
  }
  sync()
}
