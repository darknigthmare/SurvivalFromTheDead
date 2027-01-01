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
  if (
    g?.phase !== 'earth' ||
    ((g.net || g.manhattan) &&
      ((g.operation !== 'monaco' && g.manhattan?.room !== 'street') || !g.earth?.mark?.accepted?.includes(g.player?.slot)))
  )
    return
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
export function bindChart(canvas, g, engine, redraw, transmit) {
  const multiplayer = !!g.net && (g.operation === 'monaco' || g.manhattan?.room === 'street') && transmit
  if (g?.phase !== 'earth' || !g.earth || ((g.net || g.manhattan) && !multiplayer)) return
  const seq = g.earth.seq ?? 0
  const proposal = g.earth.mark
  const b = g.baseSpace
  const tools = document.createElement('div')
  tools.className = 'survey-controls'
  tools.innerHTML =
    '<output aria-live="polite"></output><div><input aria-label="Latitude en degrés" placeholder="Latitude" type="number" step="any"><input aria-label="Longitude en degrés" placeholder="Longitude" type="number" step="any"><button type="button">Viser</button><button type="button">Effacer</button></div>'
  canvas.after(tools)
  const [lat, lon] = tools.querySelectorAll('input'),
    [place, erase] = tools.querySelectorAll('button'),
    status = tools.querySelector('output')
  const send = (act, point) => {
    const follow = ['pin', 'accept'].includes(act)
    transmit({ act, seq, ...(point ? survey(b.city, point.x, point.z) : {}) })
    if (engine?.receiver) engine.receiver.channel = follow ? 'G' : 'auto'
  }
  if (multiplayer) {
    place.textContent = 'Proposer'
    const active = ownMark(g)
    if (proposal) {
      const answer = document.createElement('button')
      answer.type = 'button'
      answer.textContent = active ? 'Ne plus suivre' : 'Accepter G'
      answer.onclick = () => send(active ? 'leave' : 'accept')
      tools.append(answer)
      erase.hidden =
        proposal.owner !== g.player.slot &&
        !g.mates?.some((v) => v.slot === proposal.owner && (v.disconnected || v.left))
    } else erase.hidden = true
  }
  const sync = () => {
    const m = multiplayer ? proposal : ownMark(g)
    erase.disabled = !m
    if (!m) {
      status.textContent = multiplayer
        ? 'Touchez une rue pour proposer un rendez-vous à l’escouade.'
        : 'Touchez une rue ou entrez des coordonnées WGS84 pour la suivre au GPS.'
      lat.value = lon.value = ''
      return
    }
    const point = survey(b.city, m.x, m.z)
    lat.value = point.lat.toFixed(6)
    lon.value = point.lon.toFixed(6)
    const dx = m.x - g.player.x,
      dz = m.z - g.player.z
    const cap = (Math.round((Math.atan2(dx, -dz) * 180) / Math.PI) + 360) % 360
    status.textContent =
      (multiplayer ? `J${m.owner + 1} · ${m.accepted.length} accord(s) · ` : '') +
      `G · Rue accessible · ${Math.round(Math.hypot(dx, dz))} m à vol d’oiseau · Cap ${cap}°`
  }
  const set = (point) => {
    if (multiplayer) return send(point ? 'pin' : 'clear', point)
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
    const coord = (c) => (multiplayer ? 0.5 + (c - 0.5) * 1.14 : c)
    const pin = chartMark(b, g.player, coord(u), coord(v))
    if (pin) set(pin)
  }
  sync()
}
