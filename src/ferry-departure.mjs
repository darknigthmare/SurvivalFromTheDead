// Le dernier paquet et le reçu sont déjà validés. Cette séquence locale ne
// prolonge ni l’embarquement, ni les échanges de commandes avec le salon.
const duration = 5.4
export function playDeparture(g, done) {
  const { outcome, time } = g
  const started = performance.now()
  const seats = Object.freeze([...g.duel.departed])
  const film = (g.ferryFilm = { elapsed: 0, seats, aboard: seats.includes(g.player.slot) })
  g.mates = g.mates.filter((a) => !seats.includes(a.slot))
  g.actors = g.actors.filter((a) => a.kind !== 'rival' || !seats.includes(a.id - 49000))
  g.outcome = null
  g.prompt = null
  g.events.push({ type: 'call' })
  let frame
  function stop(complete) {
    if (g.ferryFilm !== film) return
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    delete g.ferryFilm
    g.outcome = outcome
    g.time = time
    if (complete) done()
  }
  function advance(now) {
    film.elapsed = Math.max(0, (now - started) / 1000)
    if (film.elapsed >= duration) return stop(true)
    g.time = time + film.elapsed
    frame = requestAnimationFrame(advance)
  }
  const timer = setTimeout(() => stop(true), duration * 1000 + 100)
  frame = requestAnimationFrame(advance)
  return () => stop(false)
}

// Départ vers l'ouest, puis virage vers le large. La tangente commande
// le cap. Position initiale identique à la fin de l’approche du ponton.
export function sailing(exit, film, index = 0) {
  const t = Math.max(0, (film.elapsed - 0.46 - index * 0.12) / 4.94)
  const f = t * t * (1.55 - 0.55 * t)
  const row = Math.ceil(index / 2)
  return {
    x: exit.x - 0.48 - 28 * f + (index === 0 ? 0 : (index % 2 ? 1 : -1) * (10 + 3.8 * row)),
    z: exit.z - 18.2 - 15 * f * f - row * 8,
    yaw: Math.atan2(-28, -30 * f),
    speed: Math.min(1, t * 2.15),
    f,
  }
}
export function departureCamera(g, camera, settings) {
  const film = g.ferryFilm
  if (!film) return false
  const exit = g.duel.position
  const { x, z, f } = sailing(exit, film)
  const extra = Math.max(0, 1.28 / Math.max(0.4, camera.aspect) - 1)
  camera.fov = 52
  camera.updateProjectionMatrix()
  if (settings.motion) {
    camera.position.set(x - 2.85 + 11 * f, 1.83 + 4.5 * f + extra, z - 8.35 - 6 * f - extra * 7)
    camera.lookAt(x + 0.58 - f, -0.56, z)
  } else {
    camera.position.set(exit.x - 14, 6 + extra, exit.z - 47 - extra * 18)
    camera.lookAt(exit.x - 13, -1, exit.z - 23)
  }
  return true
}
export function drawDeparture(g, c, w, h) {
  const { seats, aboard } = g.ferryFilm
  c.save()
  const compact = w < 640 || h < 450
  const margin = compact ? 12 : 28
  const width = Math.min(w - margin * 2, 720)
  const cols = Math.max(1, Math.floor(width / (compact ? 43 : 54)))
  const rows = Math.ceil(seats.length / cols)
  const stride = compact ? 20 : 26
  const left = (w - width) / 2
  const top = h - margin - 44 - rows * stride
  c.fillStyle = 'rgba(8,19,23,.88)'
  c.fillRect(left, top, width, 44 + stride * rows)
  c.fillStyle = aboard ? '#84f4da' : '#ffb17a'
  c.fillRect(left, top, 4, 44 + stride * rows)
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  c.font = '600 ' + (compact ? 16 : 21) + 'px "Barlow Condensed", sans-serif'
  c.fillText(
    aboard ? 'ÉVACUÉ · J' + (g.player.slot + 1) : 'RESTÉ À QUAI · J' + (g.player.slot + 1),
    left + 14,
    top + 21,
    width * 0.55,
  )
  c.textAlign = 'right'
  c.fillStyle = '#fffcf4'
  c.fillText('À BORD    ' + seats.length + ' / ' + g.duel.capacity, left + width - 14, top + 21, width * 0.38)
  c.textAlign = 'center'
  c.font = '600 ' + (compact ? 14 : 18) + 'px "Barlow Condensed", sans-serif'
  for (const [i, slot] of seats.entries()) {
    const x = left + (((i % cols) + 0.5) * width) / cols
    const y = top + 39 + (Math.floor(i / cols) + 0.5) * stride
    if (g.player.slot === slot) {
      c.strokeStyle = '#fffcf4'
      c.strokeRect(x - (width / cols) * 0.42, y - stride * 0.46, (width / cols) * 0.84, stride * 0.9)
    }
    c.fillStyle = slot % 2 === 0 ? '#99e3ff' : '#ffb683'
    c.fillText('J' + (slot + 1), x, y)
  }
  c.restore()
}
