import { ambience } from './microclimate.mjs'
import { shoulder } from './lean.mjs'
import { eyeLine } from './stance.mjs'
import { clear, traceCover } from './sim-space.mjs'

const names = {
  allyShot: 'Tir allié',
  enemyShot: 'Coup de feu',
  snarl: 'Infecté prêt à frapper',
  growl: 'Grognement',
  scream: 'Hurleur',
  breach: 'Chocs répétés',
  crash: 'Collision',
  break: 'Fracas',
  explosion: 'Explosion',
  motor: 'Moteur',
  decoy: 'Leurre',
  steps: 'Pas rapides',
  wings: 'Envol de pigeons',
  trainBrake: 'Freins de la rame',
  thunder: 'Tonnerre',
  siren: 'Sirène',
}
const directions = [
  'Devant',
  'Avant droite',
  'Droite',
  'Arrière droite',
  'Derrière',
  'Arrière gauche',
  'Gauche',
  'Avant gauche',
]

export function acousticPath(game, source) {
  const p = shoulder(game.player)
  const dx = source.x - p.x,
    dz = source.z - p.z,
    y = source.y ?? 1.25,
    ear = p.y + eyeLine(p)
  const r = Math.cos(p.yaw),
    s = Math.sin(p.yaw)
  const x = dx * r - dz * s,
    z = dx * s + dz * r
  const d = Math.hypot(x, z, y - ear)
  const local = game.phase === 'plane' || game.phase === 'drop' || game.phase === 'refuge'
  const occluded = !local && d > 0.35 && !clear(p, source, ear, y, 0, game)
  const kind = occluded ? traceCover(game, p, source, ear, y)?.cover?.kind : null
  const vertical = Math.abs(y - ear) > 2.9 && Math.abs(y - ear) > d * 0.16
  const loss = !occluded ? 1 : kind === 'glass' ? 0.79 : kind === 'barricade' ? 0.57 : 0.31
  const angle = Math.atan2(x, -z)
  return {
    x,
    z,
    y: y - ear,
    d,
    occluded,
    vertical,
    material: kind ?? (vertical && occluded ? 'floor' : null),
    reflection: ambience(game)?.reflection,
    cutoff: loss === 1 ? 20000 : loss * loss * 9800,
    level: ((vertical && occluded ? 0.65 : 1) * loss) / (1 + d * 0.085),
    delay: d / 343,
    pan: x / Math.max(1, d),
    direction: directions[(Math.round((angle * 4) / Math.PI) + 8) % 8],
  }
}
export function caption(g, e) {
  if (!names[e.type]) return
  if (!Number.isFinite(e.x) || !Number.isFinite(e.z)) return e.type === 'thunder' ? names[e.type] : undefined
  const a = acousticPath(g, e)
  if (a.d > 62) return
  return [
    a.direction,
    a.vertical ? (a.y < 0 ? 'en dessous' : 'au-dessus') : '',
    names[e.type],
    a.occluded ? 'étouffé' : a.d > 22 ? 'loin' : a.d < 6 ? 'proche' : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
export function reverbSend(game) {
  const env = ambience(game)
  if (env) return env.echo
  if (game?.metro?.aboard) return 0.28
  return (
    {
      bunker: 0.4,
      metro: 0.48,
      plane: 0.23,
      refuge: 0.2,
      heights: game?.heights?.floor ? 0.25 : 0.045,
      ground: 0.09,
    }[game?.phase] ?? 0
  )
}

// Deux canaux décorrélés, premières réflexions puis queue diffuse.
export function roomResponse(ctx) {
  const reverb = ctx.createConvolver()
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.75), ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const samples = impulse.getChannelData(channel)
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate
      if (t > 0.029) samples[i] = (Math.random() * 2 - 1) * Math.exp(-4.3 * t) * 0.26
    }
    for (const [delay, gain] of [
      [0.013, 1],
      [0.021, 0.78],
      [0.046, 0.5],
      [0.082, 0.35],
    ])
      samples[Math.round((delay + channel * 0.002) * ctx.sampleRate)] = gain
  }
  reverb.buffer = impulse
  return reverb
}
export function positionEffect(ctx, bus, verb, path, reflect, spatial) {
  const input = ctx.createGain()
  let out = input
  if (path?.occluded) {
    const wall = ctx.createBiquadFilter()
    wall.type = 'lowpass'
    wall.frequency.value = path.cutoff
    wall.Q.value = 0.25
    out = out.connect(wall)
  }
  if (path && path.d > 0.35) {
    if (spatial && ctx.createPanner) {
      const pan = ctx.createPanner()
      pan.panningModel = 'HRTF'
      pan.rolloffFactor = 0
      if (pan.positionX) {
        pan.positionX.value = path.x
        pan.positionY.value = path.y
        pan.positionZ.value = path.z
      } else pan.setPosition(path.x, path.y, path.z)
      out = out.connect(pan)
    } else if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner()
      pan.pan.value = path.pan
      out = out.connect(pan)
    }
  }
  if (path?.reflection && reflect > 0.1 && ctx.createDelay) {
    const bounce = ctx.createDelay(0.3),
      wall = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    bounce.delayTime.value = Math.min(0.3, path.reflection)
    wall.type = 'lowpass'
    wall.frequency.value = 2700
    gain.gain.value = reflect * 0.33
    out.connect(bounce).connect(wall).connect(gain).connect(bus)
  }
  if (reflect > 0 && verb) {
    const aux = ctx.createGain()
    aux.gain.value = reflect
    out.connect(aux).connect(verb)
  }
  out.connect(bus)
  return input
}
