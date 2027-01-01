import { acousticPath } from './acoustics.mjs'

// A pulse received on the selected frequency. The carrier is radio, so
// distant stations remain audible. A low click indicates the rear.
export function locate(g, field) {
  if (g.mode === 'hardcore' || !field.pointer) return
  const destination = field.choices.find((a) => a.id === field.channel)?.point
  if (!destination) return
  const path = acousticPath(g, { x: destination.x, z: destination.z, y: destination.y ?? 1.4 })
  const { angle, metres } = field.pointer
  const rear = Math.cos(angle) < 0
  const family = field.channel.startsWith('lift')
    ? 'lift'
    : destination.kind === 'boat' || destination.kind === 'train' || field.channel.startsWith('ex')
      ? 'exit'
      : g.phase === 'plane' || g.extraction || g.tokyo?.outage
        ? 'siren'
        : 'signal'
  return {
    angle: g.player.yaw - angle,
    rear,
    blocked: path.occluded,
    family,
    metres,
    label: path.direction + (path.occluded ? ' · obstacle' : '') + ' · ' + metres + ' m',
    interval: 0.255 + Math.min(0.99, metres * 0.015) + (path.occluded ? 0.087 : 0),
  }
}
export function listenTo(receiver, g, field, sound, listen) {
  if (!listen) {
    receiver.nextPing = 0
    return
  }
  const cue = locate(g, field)
  if (!cue) return
  if (!receiver.nextPing || receiver.nextPing <= g.time || receiver.lastFrequency !== field.channel) {
    receiver.nextPing = g.time + cue.interval
    receiver.lastFrequency = field.channel
    sound?.fx?.('locate', cue, g)
  }
  return cue
}
