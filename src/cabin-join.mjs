// Both shots land exactly on the game camera. No extra simulation delay
// even when the host cuts the film in the middle of a network interval.
export function ease(value) {
  const x = Math.max(0, Math.min(1, value))
  return x * x * x * (x * (x * 6 - 15) + 10)
}
export function approachEyes(g, camera) {
  const u = g.intro / 2.42,
    k = ease(u),
    p = g.player
  const settle = Math.sin(Math.PI * u) ** 2
  // Preserve the eye line, shoulder lean, focal length and live aircraft
  // roll supplied by the normal camera at the start of this render pass.
  camera.position.x += ((g.flight ? 0.21 : 0.39) - camera.position.x) * k + 0.07 * settle
  camera.position.y += (2.08 - camera.position.y) * k - 0.085 * settle
  camera.position.z += (p.z - (g.flight ? 5 : 6.5) - camera.position.z) * k
  camera.rotation.x += (p.pitch - 0.12 - camera.rotation.x) * k - 0.034 * settle
  camera.rotation.y += (g.flight ? -0.27 : 0.195) * k + 0.032 * settle
  camera.rotation.z += (0.057 - camera.rotation.z) * k - 0.022 * settle
  camera.fov += (57 - camera.fov) * k
}
export function handover(client, g, settings, now) {
  const enabled = settings.motion && g.phase === 'plane'
  const left = enabled ? g.intro || 0 : 0
  if (enabled && !left && client.lastFilm > 0.14) {
    client.cutAt = now
    client.cutStrength = ease(client.lastFilm / 0.85)
  }
  client.lastFilm = left
  if (!enabled || left) client.cutAt = undefined
  const cut = client.cutAt == null ? 0 : client.cutStrength * (1 - ease((now - client.cutAt) / 310))
  const lift = left ? ease(left / 0.98) : cut
  // Slide the whole view model, including both gloves, up from below
  // the frame. The first active simulation tick is always fully playable.
  const sight = client.gunCamera
  sight.position.set(0.055 * lift, 0.75 * lift, 0)
  sight.rotation.set(0.11 * lift, 0.07 * lift, -0.16 * lift, 'YXZ')
  return { lift, cut }
}
