import { blades } from './blade-catalog.mjs'
import { ambience, drizzle } from './microclimate.mjs'
// Original sound design. The noise buffer, oscillators and envelopes are generated
// locally. Effects use audio time, while footsteps and alarms follow simulation time.
import { engineMask } from './cabin-acoustics.mjs'
import { acousticPath, roomResponse, reverbSend, positionEffect } from './acoustics.mjs'
import { tuned } from './armory.mjs'
import { Score, score } from './rhythm-score.mjs'
import { movement } from './tension.mjs'
const jitter = () => 0.94 + Math.random() * 0.12

export class Sound {
  constructor(settings) {
    this.settings = settings
    this.loops = []
    this.beds = []
    this.score = new Score()
    this.lastHit = -1
  }

  unlock() {
    try {
      if (!this.ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
        if (!Audio) return
        const ctx = new Audio()
        const mix = ctx.createDynamicsCompressor()
        mix.threshold.value = -12
        mix.knee.value = 10
        mix.ratio.value = 5
        mix.attack.value = 0.002
        mix.release.value = 0.14
        const master = ctx.createGain()
        master.gain.value = 0
        mix.connect(master).connect(ctx.destination)
        const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; ++i) data[i] = Math.random() * 2 - 1
        const effects = ctx.createGain(),
          ambience = ctx.createGain(),
          environment = ctx.createGain()
        effects.connect(mix)
        ambience.connect(environment).connect(mix)
        const verb = ctx.createConvolver ? roomResponse(ctx) : null
        verb?.connect(effects)
        Object.assign(this, { ctx, mix, master, noise, effects, ambience, verb, environment })
        this.volume()
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    } catch {
      // An unavailable or disabled audio device must never block deployment.
      this.ctx = null
    }
  }

  volume() {
    if (!this.ctx) return
    const { muted, volume } = this.settings
    const level = muted ? 0 : (volume / 100) ** 1.35
    const now = this.ctx.currentTime
    this.master.gain.setTargetAtTime(level, now, 0.012)
    this.effects.gain.setTargetAtTime(((this.settings.effects ?? 90) / 100) ** 2, now, 0.018)
    this.ambience.gain.setTargetAtTime(((this.settings.ambience ?? 78) / 100) ** 2, now, 0.018)
  }

  // A noise voice sweeps the filter; an oscillator sweeps its pitch. Continuous
  // voices can modulate their gain for rotor beats, engine vibration or gusts.
  voice(shape, hz, to, gain, seconds, delay = 0, pan = 0, pulse = 0, destination = null) {
    const { ctx } = this
    const mix = destination ?? this.ambience
    const start = ctx.currentTime + delay
    const env = ctx.createGain()
    const filtered = shape === 'lowpass' || shape === 'bandpass' || shape === 'highpass'
    let src, pitch
    if (filtered) {
      src = ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = shape
      filter.Q.value = shape === 'bandpass' ? 1.4 : 0.6
      src.connect(filter).connect(env)
      pitch = filter.frequency
    } else {
      src = ctx.createOscillator()
      src.type = shape
      src.connect(env)
      pitch = src.frequency
    }
    pitch.setValueAtTime(hz, start)
    if (pan && ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      env.connect(stereo).connect(mix)
    } else env.connect(mix)
    const volume = env.gain
    volume.setValueAtTime(0, start)
    if (seconds) {
      pitch.exponentialRampToValueAtTime(to, start + seconds)
      volume.linearRampToValueAtTime(gain, start + Math.min(seconds / 10, 0.009))
      volume.exponentialRampToValueAtTime(0.0001, start + seconds)
    } else {
      volume.setTargetAtTime(gain, start, 0.18)
      let mod
      if (pulse) {
        mod = ctx.createOscillator()
        mod.frequency.value = pulse
        const depth = ctx.createGain()
        depth.gain.setValueAtTime(0, start)
        depth.gain.setTargetAtTime(gain * 0.66, start, 0.18)
        mod.connect(depth).connect(volume)
        mod.start(start)
        this.loops.push({ src: mod, volume: depth.gain })
      }
      this.loops.push({ src, volume })
    }
    if (filtered) src.start(start, Math.random() * 2)
    else src.start(start)
    if (seconds) src.stop(start + seconds + 0.01)
  }

  fx(type, event = {}, game = null) {
    if (!this.ctx || this.settings.muted || !this.settings.volume) return
    const p = game?.player
    const path = p && Number.isFinite(event.x) && Number.isFinite(event.z) ? acousticPath(game, event) : null
    if (path?.d > 62) return
    const pan = !path && p && event.angle != null ? Math.sin(p.yaw - event.angle) : 0
    const now = this.ctx.currentTime
    if (['explosion', 'shot', 'damage', 'scream'].includes(type)) {
      const trim = this.environment.gain
      trim.cancelScheduledValues(now)
      trim.setTargetAtTime(0.45, now, 0.016)
      trim.setTargetAtTime(1, now + 0.12, 0.25)
    }
    if (type === 'breach' && now < (this.nextImpact ?? 0)) return
    if (type === 'breach') this.nextImpact = now + 0.1
    let bus
    const play = (shape, hz, to, gain, seconds, delay = 0) => {
      bus ??= positionEffect(
        this.ctx,
        this.effects,
        this.verb,
        path,
        reverbSend(game),
        this.settings.spatial !== false,
      )
      this.voice(
        shape,
        hz,
        to,
        gain * (path?.level ?? 1),
        seconds,
        delay + (path?.delay ?? 0),
        pan * 0.87,
        0,
        bus,
      )
    }
    const snap = (delay = 0, strength = 1) => {
      play('bandpass', 3800 * jitter(), 1230, 0.32 * strength, 0.072, delay)
      play('triangle', 870, 230, 0.1 * strength, 0.043, delay + 0.012)
    }
    const thud = (strength, delay = 0) => {
      play('sine', 135 * jitter(), 38, 0.26 * strength, 0.24, delay)
      play('lowpass', 920, 160, 0.62 * strength, 0.19, delay)
    }
    switch (type) {
      case 'panelKnock':
        snap(0, 0.6)
        thud(0.75, 0.03)
        play('bandpass', 1640, 250, 0.36, 0.33, 0.036)
        play('triangle', 190, 131, 0.08, 0.48, 0.012)
        break
      case 'caseKnock':
        snap(0, 0.16)
        play('bandpass', 470, 103, 0.19, 0.1, 0.024)
        break
      case 'bagFall':
        snap(0, 0.28)
        thud(0.94, 0.32)
        play('bandpass', 386, 125, 0.45, 0.17, 0.328)
        snap(0.423, 0.54)
        break
      case 'breachAir':
        thud(1.05)
        play('highpass', 4700, 1150, 0.33, 2.4)
        play('bandpass', 1400, 430, 0.3, 5.1, 0.16)
        break
      case 'airDoor':
        snap(0, 0.58)
        thud(0.39, 0.14)
        break
      case 'onFire':
        thud(0.66)
        play('lowpass', 1800, 380, 0.23, 3.6)
        break
      case 'sprayAir':
        play('highpass', 4000, 2000, 0.29, 1.07)
        break
      case 'lowFlight':
        for (const delay of [0, 0.45, 0.9]) play('sine', 710, 710, 0.061, 0.23, delay)
        break
      case 'penetrate':
        if (event.material === 'glass') play('highpass', 6400, 2400, 0.22, 0.19)
        else if (event.material === 'sheet') {
          play('triangle', 2370, 790, 0.078, 0.31)
          play('bandpass', 3800, 1160, 0.48, 0.23)
        } else play('bandpass', 970, 240, 0.38, 0.13)
        break
      case 'sever':
        thud(0.49)
        break
      case 'wings':
        for (let i = 0; i < 7; i++) {
          play('bandpass', 1290 * jitter(), 485, .35 / (1 + i * .24), .095, .117 * i)
          play('highpass', 4600, 2110, .08 / (1 + i * .16), .07, .117 * i + .042)
        }
        break
      case 'steps':
        play('lowpass', 690 * jitter(), 130, 0.52, 0.18)
        play('bandpass', 2480 * jitter(), 590, 0.24, 0.12, 0.022)
        break
      case 'departure':
        play('lowpass', 94, 570, 0.68, 2.9)
        play('triangle', 48, 147, 0.075, 2.82)
        play('bandpass', 540, 1840, 0.15, 2.48, 0.24)
        for (let i = 0; i < 6; i++) thud(0.48, 0.6 + Math.sqrt(i) * 0.83)
        break
      case 'trainBrake':
        play('bandpass', 3000, 350, 0.75, 2.4)
        play('sine', 1160, 480, 0.09, 1.35)
        play('lowpass', 470, 63, 0.8, 2.8)
        break
      case 'breach':
        thud(1.2)
        play('bandpass', 3400, 625, 0.4, 0.22, 0.019)
        break
      case 'motor':
        play('sawtooth', 48, 120, 0.053, 0.54)
        break
      case 'crash':
      case 'break':
      case 'build':
        play('highpass', type === 'break' ? 6500 : 3000, 350, 0.27, 0.25)
        play('lowpass', 720, 80, 0.51, 0.28)
        break
      case 'explosion':
        play('lowpass', 1600, 47, 0.88, 1.3)
        play('sine', 125, 31, 0.38, 0.72)
        break
      case 'click':
        snap(0, 0.65)
        play('sine', 1300, 1060, 0.055, 0.052)
        break
      case 'shot':
      case 'allyShot':
      case 'enemyShot': {
        const far = type !== 'shot'
        const gun = tuned(
          game?.weapon,
          game?.phase === 'refuge' && !game?.range ? undefined : game?.player?.mods,
        )
        if (!far && gun.silent) {
          // Claquement de la corde, vibration des branches, carreau qui siffle.
          play('triangle', 190 * jitter(), 62, 0.5, 0.09)
          play('bandpass', 980, 330, 0.34, 0.07)
          play('sine', 118, 96, 0.13, 0.27, 0.02)
          play('highpass', 5200, 2400, 0.07, 0.16, 0.03)
          break
        }
        const heavy = !far && ['scatter', 'precision', 'support', 'twin'].includes(gun.family)
        const compact = !far && ['pistol', 'pdw'].includes(gun.family)
        const quiet = far ? !!event.quiet : [1, 4].includes(gun.muzzle)
        const tail = (heavy ? 0.54 : compact ? 0.16 : 0.29) * (quiet ? 0.42 : 1)
        const punch = (heavy ? 1.45 : compact ? 0.7 : 1) * (quiet ? 0.45 : 1)
        play('lowpass', quiet ? 1650 : far ? 2600 : 7800, 280, punch, tail * 0.55)
        play(
          'triangle',
          (compact ? 210 : 146) * jitter() * (far ? 1 : gun.tone * (1 + gun.variant * 0.055)),
          32,
          0.39 * punch,
          tail,
        )
        if (!far && gun.mode === 'bolt') {
          snap(0.21, 0.85)
          snap(0.5, 0.61)
        } else if (!far && gun.mode === 'lever') {
          snap(0.13, 0.78)
          snap(0.27, 1.05)
        }
        play('lowpass', 1350 * jitter(), 95, 0.88 * punch, tail * 1.7, 0.018)
        play('bandpass', 1300, 660, 0.22, tail, 0.11)
        if (!far) snap(heavy ? 0.37 : 0.04, heavy ? 1 : 0.42)
        break
      }
      case 'empty':
        snap()
        break
      case 'reload':
        snap()
        play('bandpass', 720, 2290, 0.55, 0.46, 0.18)
        snap(0.61, 1.35)
        snap(1.11)
        snap(1.21, 1.35)
        break
      case 'melee':
        if (event.blade) {
          // Plus l'arme est longue et lourde, plus le sifflement est grave et tardif.
          const b = blades[event.blade]
          const pace = Math.min(1, (b.time - 0.3) / 0.9)
          play('bandpass', 620 - 330 * pace, 3100 - 1700 * pace, 0.62, b.time * 0.62, b.time * b.contact * 0.35)
          break
        }
        play('bandpass', 340, 2500, 0.74, 0.57)
        break
      case 'bladeHit': {
        const b = blades[event.blade]
        const blunt = b?.stagger || b?.noise > 0.3
        if (event.hard) {
          thud(0.9)
          play('triangle', blunt ? 620 : 1850, blunt ? 210 : 940, 0.13, 0.24, 0.005)
        } else {
          play('lowpass', blunt ? 760 : 1500, 130, blunt ? 0.86 : 0.55, 0.15)
          if (!blunt) play('bandpass', 2900 * jitter(), 1100, 0.24, 0.09, 0.012)
          else thud(0.62)
        }
        break
      }
      case 'skyflare':
        play('highpass', 1500, 6800, 0.5, 1.25)
        play('lowpass', 900, 210, 0.5, 0.2)
        play('lowpass', 420, 90, 0.5, 0.5, 1.45)
        play('highpass', 5200, 3600, 0.1, 3.2, 1.5)
        break
      case 'snap':
        play('bandpass', 2300 * jitter(), 480, 0.6, 0.09)
        play('triangle', 1700, 320, 0.16, 0.12, 0.01)
        thud(0.5, 0.05)
        break
      case 'pin':
        snap(0, 0.42)
        play('triangle', 2900, 2100, 0.05, 0.11, 0.05)
        break
      case 'toss':
        play('bandpass', 420, 1700, 0.42, 0.3)
        play('triangle', 3300, 2500, 0.035, 0.1, 0.06)
        break
      case 'clink':
        play('bandpass', 2600 * jitter(), 900, 0.3, 0.06)
        play('triangle', event.kind === 'incendiaire' ? 3100 : 1500, 900, 0.07, 0.1)
        break
      case 'blaze':
        play('highpass', 6200, 2300, 0.42, 0.28)
        play('lowpass', 1300, 190, 0.66, 1.1, 0.05)
        break
      case 'smoke':
        play('highpass', 5200, 2600, 0.3, 2.6)
        play('bandpass', 1700, 620, 0.14, 3.2, 0.08)
        break
      case 'flash':
        play('highpass', 7200, 1800, 0.8, 0.16)
        play('lowpass', 2100, 70, 0.8, 0.5)
        play('sine', 3900, 3820, 0.05, 1.6, 0.06)
        break
      case 'damage':
        thud(1.5)
        play('bandpass', 2400, 440, 0.75, 0.31)
        break
      case 'hit':
        // Multiple pellets landing in the same frame share an impact.
        if (this.ctx.currentTime - this.lastHit < 0.04) return
        this.lastHit = this.ctx.currentTime
        play('bandpass', 2100, 470, 0.54, 0.16, 0.026)
        if (event.plated) play('triangle', 4200, 1650, 0.18, 0.2, 0.04)
        if (event.headshot) play('sine', 1940, 1550, 0.1, 0.14, 0.035)
        break
      case 'kill':
        play('triangle', 1150, 310, 0.21, 0.23, 0.055)
        thud(0.59, 0.17)
        break
      case 'scream':
        play('sawtooth', 172, 795, 0.052, 0.77)
        play('bandpass', 890, 2600, 1.52, 0.88)
        play('bandpass', 2650, 420, 1.38, 1.48, 0.26)
        play('sawtooth', 510, 94, 0.057, 1.18, 0.27)
        break
      case 'siren':
        play('sawtooth', 390, 810, 0.036, 0.55)
        play('sawtooth', 810, 390, 0.033, 0.69, 0.51)
        play('bandpass', 1180, 620, 0.15, 0.84, 0.28)
        break
      case 'thunder':
        play('lowpass', 820, 60, 1.62, 3.8)
        play('lowpass', 170, 55, 1.36, 4.7, 0.26)
        play('lowpass', 800, 160, 0.41, 1.38, 0.49)
        break
      case 'door':
        thud(1.7)
        play('lowpass', 210, 590, 0.42, 2.1, 0.14)
        snap(0.62)
        break
      case 'locate': {
        const base = { lift: 940, exit: 570, siren: 350, signal: 764 }[event.family] || 764
        const hz = base * (event.blocked ? 0.69 : 1)
        const volume = event.blocked ? 0.053 : 0.083
        play('sine', hz, event.family === 'siren' ? hz * 1.6 : hz * 0.85, volume, 0.126)
        if (event.family === 'lift' || event.family === 'exit')
          play('triangle', hz * 0.72, hz * 0.57, volume * 0.8, 0.083, 0.086)
        if (event.rear) play('lowpass', 427, 112, 0.54, 0.092, 0.154)
        if (!event.blocked) play('bandpass', 2910, 1540, 0.12)
        break
      }
      case 'beacon':
        play('sine', 787, 608, 0.058, 0.17, 0.19)
        break
      case 'pulse':
        thud(0.22)
        thud(0.14, 0.125)
        break
      case 'tune':
        snap(0, 0.35)
        play('bandpass', 3920, 1040, 0.1, 0.095, 0.028)
        play('sine', 1120, 1110, 0.047, 0.034, 0.105)
        break
      case 'latch':
        thud(0.38)
        snap(0.08, 0.56)
        break
      case 'recorder':
      case 'radio':
        snap()
        play('bandpass', 7600, 1900, 0.28, 0.69)
        play('sine', 1480, 1494, 0.094, 0.1, 0.09)
        play('sine', 1480, 1494, 0.094, 0.1, 0.28)
        break
      case 'snarl': {
        const hz =
          {
            walker: 94,
            runner: 157,
            brute: 54,
            screamer: 201,
            armored: 77,
            sleeper: 134,
            climber: 113,
            nocturnal: 63,
          }[event.kind] || 93
        play('bandpass', hz * 2.7, hz * 12, 1.08, 0.23)
        play('sawtooth', hz, hz * 1.52, 0.053, 0.17, 0.03)
        if (event.kind === 'armored') play('highpass', 5100, 2400, 0.14, 0.12, 0.17)
        if (event.kind === 'brute') thud(1.05, 0.26)
        break
      }
      case 'growl':
        play('sawtooth', 93 * jitter(), 43, 0.064, 0.82)
        play('bandpass', 560 * jitter(), 155, 1.05, 0.94)
        play('bandpass', 920, 640, 0.63, 0.51, 0.11)
        break
      case 'loot':
      case 'heal':
        play('bandpass', 1970, 4400, 0.32, 0.55)
        snap(0.13)
        play('sine', 870, 1450, 0.087, 0.16, 0.17)
        break
      case 'decoy':
        play('triangle', 860, 1780, 0.28, 0.18)
        play('sine', 1760, 900, 0.32, 0.19, 0.12)
        break
      case 'jump':
        thud(0.48)
        break
      case 'drop':
        play('lowpass', 3900, 155, 0.75, 1.16)
        thud(1.3, 0.2)
        break
      case 'land':
        thud(1.2)
        thud(0.66, 0.11)
        break
      case 'message':
      case 'call':
        play('bandpass', 3100, 1500, 0.14, 0.56)
        play('sine', 980, 960, 0.11, 0.18)
        if (type === 'call') play('sine', 980, 960, 0.11, 0.18, 0.19)
        break
      case 'end':
        thud(1.35)
        play('lowpass', 2300, 110, 0.94, 1.48)
        if (game?.outcome !== 'dead') play('sine', 630, 1330, 0.12, 0.45, 0.12)
        break
    }
  }

  // Fondu entre deux nappes. Le reste du décor sonore continue.
  bed(moment) {
    const now = this.ctx.currentTime
    for (const { src, volume } of this.beds) {
      volume.setTargetAtTime(0, now, 0.7)
      src.stop(now + 3.5)
    }
    const kept = this.loops
    this.loops = []
    for (const [shape, hz, gain, pulse, pan] of score[moment]?.bed ?? [])
      this.voice(shape, hz, hz, gain, 0, 0, pan, pulse)
    this.beds = this.loops
    this.loops = kept
  }

  stop() {
    this.scene = null
    this.nextMotor = 0
    if (!this.ctx) return
    const now = this.ctx.currentTime
    for (const { src, volume } of [...this.loops, ...this.beds]) {
      volume.setTargetAtTime(0, now, 0.03)
      src.stop(now + 0.17)
    }
    this.loops.length = this.beds.length = 0
    this.bedded = null
  }

  update(game) {
    if (!this.ctx) return
    if (!game || game.phase === 'end' || this.settings.muted || !this.settings.volume) {
      if (this.scene) this.stop()
      return
    }
    const { time, phase, player } = game
    if (game.crossing && time >= (this.nextMotor || 0)) {
      const { engine, speed, towing, quiet } = game.crossing
      this.nextMotor = time + 0.1
      const rate = Math.abs(speed) / 14
      if (!towing && (engine === 'ok' || engine === 'fixed')) {
        const rpm = 45 + rate * 68
        const level = quiet ? 0.43 : 1
        this.voice('triangle', rpm, rpm * 0.94, level * 0.12, 0.21, 0, -0.21, 0, this.effects)
        this.voice('triangle', rpm * 1.04, rpm, level * 0.093, 0.217, 0.028, 0.2, 0, this.effects)
      } else if (towing) {
        this.voice('triangle', 88, 59, 0.19, 0.19, 0, 0.47, 0, this.effects)
      } else if (engine === 'repair') {
        this.voice('bandpass', 361, 233, 0.16, 0.098, 0, -0.13, 0, this.effects)
      }
      if (rate > 0.08) this.voice('lowpass', 710 + 1230 * rate, 770, 0.46 * rate, 0.36)
    } else if (game.vehicle && time >= (this.nextMotor || 0)) {
      this.nextMotor = time + 0.09
      const hz = game.vehicle.hp && game.vehicle.fuel ? 42 + Math.abs(game.vehicle.v) * 4 : 0
      if (hz) this.voice('triangle', hz, hz * 0.92, 0.17, 0.19, 0, 0, 0, this.effects)
    } else if (!game.vehicle && !game.crossing) this.nextMotor = 0
    const entered = this.score.read(movement(game), game.phaseTime)
    if (entered)
      for (const [shape, hz, to, gain, seconds, delay, pan] of score[entered].cue)
        this.voice(shape, hz, to, gain, seconds, delay, pan)
    const transport = game.extraction?.exit.kind
    const scene = game.crossing
      ? 'crossing'
      : phase === 'drop' && player.descent?.open > 0.19
        ? 'canopy'
        : game.extraction
          ? transport || 'evac'
          : phase
    const raining = phase === 'tokyo' || drizzle(game) > 0.2
    const environment = ambience(game)
    const covered = raining && ['workshop','tile'].includes(environment?.surface) ? (environment.leak > 0.24 ? 1 : 2) : 0
    if(time>=(this.nextSpray??0)||this.nextSpray>time+1){
      this.nextSpray=time+.18
      for(const q of (game.earth??game).services?.pipes??[]){
        const dx=q.x-game.player.x,dz=q.z-game.player.z,d=Math.hypot(dx,dz)
        if(d>22||q.until<=game.time||(game.earth??game).services.drained.includes(q.feed))continue
        const pan=(dx*Math.cos(game.player.yaw)-dz*Math.sin(game.player.yaw))/(d+1)
        this.voice('highpass',3600,1640,.19*(1-d/22)*Math.min(1,(q.until-game.time)/3),.4,.065,pan)
      }
    }
    if (this.scene !== scene || this.raining !== raining || this.covered !== covered) {
      this.covered = covered
      this.raining = raining
      this.stop()
      this.scene = scene
      this.nextStep = time
      this.nextCue = time + 0.75
      this.nextSurge = time
      const loop = (shape, hz, gain, pulse, pan = 0) => this.voice(shape, hz, hz, gain, 0, 0, pan, pulse)
      if (scene === 'plane') {
        loop('triangle', 59, 0.096, 14)
        loop('lowpass', 520, 0.54, 0.23, -0.32)
        loop('bandpass', 1580, 0.135, 0.36, 0.4)
      } else if (scene === 'canopy') {
        this.voice('highpass', 3200, 270, 0.56, 0.47, 0, 0, 0, this.effects)
        this.voice('triangle', 123, 44, 0.26, 0.34, 0.06, 0, 0, this.effects)
        this.voice('bandpass', 820, 240, 0.42, 0.55, 0.3, -0.25, 0, this.effects)
        loop('lowpass', 690, 0.31, 0.74, -0.24)
        loop('bandpass', 1750, 0.081, 2.4, 0.46)
      } else if (scene === 'drop') {
        loop('lowpass', 1330, 0.65, 0.63, -0.45)
        loop('bandpass', 680, 0.76, 0.88, 0.45)
      } else {
        loop('lowpass', 410, 0.29, 0.14, -0.38)
        loop('bandpass', 1690, 0.065, 0.31, 0.45)
        if (raining) {
          const through = covered === 2 ? 0.14 : covered ? 0.48 : 1
          loop('bandpass', 4800 * through, 0.063 * through, 0.17, -0.55)
          loop('bandpass', 7700 * through, 0.051 * through, 0.23, 0.55)
          loop('lowpass', covered ? 530 : 950, covered ? 0.09 : 0.14, 0.12)
        }
        if (phase === 'metro') {
          loop('lowpass', 180, 0.45, 2.2, -0.23)
          loop('bandpass', 950, 0.16, 0.29, 0.21)
          if (game.metro.aboard || transport === 'train') loop('triangle', 68, 0.058, 7.3)
        }
        if (phase === 'bunker') {
          loop('sine', 52, 0.048, 5.1)
          loop('triangle', 101, 0.012, 2.1)
        }
        if (scene === 'bunker') loop('triangle', 72, 0.066, 4.5)
        if (scene === 'crossing') {
          loop('lowpass', 485, 0.32, 1.14, -0.22)
          loop('bandpass', 1720, 0.11, 0.65, 0.33)
        }
        if (scene === 'boat') {
          loop('triangle', 94, 0.083, 22, -0.16)
          loop('lowpass', 720, 0.54, 14, -0.26)
          loop('bandpass', 2480, 0.17, 0.7, 0.33)
        }
        if (scene === 'convoy') {
          loop('triangle', 48, 0.088, 7.8, -0.25)
          loop('lowpass', 346, 0.34, 4.1)
          loop('bandpass', 980, 0.16, 20, 0.43)
        }
        if (scene === 'floatplane') {
          loop('triangle', 118, 0.088, 28, -0.16)
          loop('bandpass', 880, 0.34, 19, 0.32)
          loop('lowpass', 1930, 0.19, 0.81)
        }
        if (scene === 'evac') {
          loop('lowpass', 440, 0.9, 9.2)
          loop('triangle', 76, 0.098, 9.2)
          loop('bandpass', 1250, 0.26, 18.4)
        }
      }
    }
    if (this.bedded !== this.score.now) {
      this.bedded = this.score.now
      this.bed(this.bedded)
    }
    if (scene === 'plane' && time >= this.nextSurge) {
      this.nextSurge = time + 0.192
      const mask = engineMask(game)
      if (mask > 0.08) {
        this.voice('lowpass', 310 + 250 * mask, 190, 0.46 * mask, 0.48)
        this.voice('bandpass', 617 + 221 * mask, 480, 0.19 * mask, 0.46, 0.071)
      }
    }
    if (scene !== 'drop' && time >= this.nextStep && !player.vy && !game.vehicle && player.speed > 0.6) {
      this.nextStep = time + Math.max(0.245, Math.min(0.49, 1.72 / player.speed))
      this.foot = !this.foot
      const pan = this.foot ? -0.22 : 0.22
      const gain = 1 - (player.crouch ?? 0) * 0.68
      this.voice('lowpass', 570 * jitter(), 120, gain * 0.57, 0.22, 0, pan)
      const footTone =
        { snow: 3400, aluminium: 880, tile: 2950, workshop: 1640 }[environment?.surface] ?? 2350
      this.voice('bandpass', footTone, 580, gain * 0.23, 0.17, 0.021, pan)
      if (environment?.wet > 0.1)
        this.voice('highpass', 4350 * jitter(), 1410, gain * 0.18 * environment.wet, 0.205, 0.048, pan)
      if (environment?.surface === 'snow') this.voice('bandpass', 1300, 360, gain * 0.18, 0.29, 0.054, pan)
      if (environment?.surface === 'aluminium' || environment?.surface === 'tile')
        this.voice('sine', footTone * 0.39, footTone * 0.37, gain * 0.038, 0.103, 0.015, pan)
    }
    if (time >= this.nextCue) {
      if (scene === 'plane') {
        this.nextCue += 2.45
        this.voice('triangle', 760, 705, 0.06, 0.61)
        this.voice('triangle', 760, 705, 0.06, 0.61, 0.32)
      } else {
        this.nextCue = time + 5 + Math.random() * 5
        if (phase === 'ground') this.voice('lowpass', 550, 80, 0.64, 2.8, 0, Math.random() * 2 - 1)
      }
    }
  }
}
