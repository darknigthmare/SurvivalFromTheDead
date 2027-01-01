import { voiceControls } from './voice-controls.mjs'
import { voiceRate, voiceFrames, voiceBytes } from './voice-route.mjs'
import { acousticPath, positionEffect } from './acoustics.mjs'

// Rééchantillonnage indépendant du rendu 3D, trames de 40 ms.
const processor = `class Micro extends AudioWorkletProcessor {
  constructor() {
    super()
    this.buf = new Int16Array(${voiceFrames})
    this.pos = this.phase = this.total = this.count = 0
  }
  process(inputs) {
    for (const sample of inputs[0]?.[0] || []) {
      this.total += sample
      this.count++
      this.phase += ${voiceRate}
      if (this.phase < sampleRate) continue
      this.phase -= sampleRate
      this.buf[this.pos++] = Math.round(Math.min(1,Math.max(-1,this.total / this.count))*32767)
      this.count = this.total = 0
      if (this.pos === this.buf.length) {
        this.port.postMessage(this.buf)
        this.pos = 0
      }
    }
    return true
  }
}
registerProcessor('massilia-mono',Micro)`
const worklets = new WeakMap()
function load(ctx) {
  if (!worklets.has(ctx)) {
    const url = URL.createObjectURL(new Blob([processor], { type: 'text/javascript' }))
    worklets.set(
      ctx,
      ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url)),
    )
  }
  return worklets.get(ctx)
}
export function teamVoice(game, sound, transmit, listenOnly = false) {
  const { ctx, settings } = sound
  const clocks = new Map()
  const pending = new Map()
  const controls = voiceControls(game, listenOnly, (rules) => {
    for (const [player, { slot, radio }] of pending) {
      if (!controls.silenced(slot, radio)) continue
      player.stop()
      pending.delete(player)
      clocks.delete(slot)
    }
    if (game.rx && controls.silenced(game.rx.slot, game.rx.radio)) game.rx = null
    transmit(JSON.stringify({ type: 'voiceRules', rules }))
  })
  const listeners = new AbortController()
  const opts = { signal: listeners.signal, capture: true }
  let key,
    stream,
    source,
    recorder,
    token = 0
  const stop = () => {
    ++token
    key = null
    if (recorder) {
      recorder.port.close()
      recorder.disconnect()
    }
    source?.disconnect()
    stream?.getTracks().forEach((t) => t.stop())
    recorder = source = stream = null
    game.tx = ''
  }
  async function start(channel) {
    if (
      listenOnly ||
      key ||
      !game.player ||
      game.outcome ||
      document.hidden ||
      document.querySelector('dialog[open]')
    )
      return
    key = channel
    const request = ++token
    game.tx = 'Autorisation micro…'
    try {
      if (!ctx?.audioWorklet || !navigator.mediaDevices?.getUserMedia) throw Error()
      const mic = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true,
        },
        video: false,
      })
      if (request !== token) return mic.getTracks().forEach((t) => t.stop())
      stream = mic
      await load(ctx)
      if (request !== token) return
      source = ctx.createMediaStreamSource(mic)
      recorder = new AudioWorkletNode(ctx, 'massilia-mono', { numberOfOutputs: 0 })
      recorder.port.onmessage = ({ data }) => {
        if (token !== request) return
        const packet = new Uint8Array(voiceBytes)
        packet[0] = channel === 'radio' ? 1 : 0
        new Int16Array(packet.buffer, 2).set(data)
        transmit(packet)
      }
      source.connect(recorder)
      game.tx = channel === 'radio' ? 'MICRO · RADIO ÉQUIPE' : 'MICRO · PROXIMITÉ'
    } catch {
      if (request !== token) return
      stop()
      game.rx = {
        until: performance.now() + 2800,
        text: 'Micro indisponible · Vérifiez HTTPS et les permissions',
      }
    }
  }
  function play(frame) {
    if (!ctx || frame.byteLength !== voiceBytes || settings.muted || !settings.speech || !game.player) return
    const [radio, slot] = new Uint8Array(frame)
    if (controls.silenced(slot, radio)) return
    const actor = game.mates?.find((m) => m.slot === slot)
    if (!actor) return
    const time = ctx.currentTime
    const pos = acousticPath(game, { ...actor, y: actor.y + 1.58 })
    let start = clocks.get(slot) || 0
    if (start < time) start = time + 0.065
    if (start - time > 0.26) return
    const pcm = new Int16Array(frame, 2)
    const audio = ctx.createBuffer(1, voiceFrames, voiceRate)
    const out = audio.getChannelData(0)
    const hiss = radio
      ? Math.min(
          0.024,
          0.001 + (game.rain || 0) * 0.004 + pos.d * 0.00005 + (game.phase === 'metro' ? 0.003 : 0),
        )
      : 0
    for (let i = 0; i < pcm.length; i++) out[i] = pcm[i] / 32768 + hiss * (Math.random() * 2 - 1)
    const player = ctx.createBufferSource()
    player.buffer = audio
    const gain = positionEffect(ctx, sound.mix, null, radio ? null : pos, 0, settings.spatial)
    gain.gain.value = (settings.speech / 100) ** 2 * (radio ? 1.1 : Math.min(1, pos.level * 1.42))
    if (radio) {
      const high = ctx.createBiquadFilter(),
        low = ctx.createBiquadFilter()
      high.type = 'highpass'
      high.frequency.value = 320
      low.frequency.value = 3200
      player.connect(high).connect(low).connect(gain)
    } else player.connect(gain)
    pending.set(player, { slot, radio })
    player.onended = () => pending.delete(player)
    player.start(start)
    clocks.set(slot, start + audio.duration)
    game.rx = {
      slot,
      radio,
      until: performance.now() + 360,
      text: 'J' + (slot + 1) + ' · ' + (radio ? 'Radio' : pos.direction),
    }
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
      for (const channel of ['speak', 'radio']) if (e.code === settings.keys[channel]) start(channel)
    },
    opts,
  )
  window.addEventListener(
    'keyup',
    (e) => {
      if (key && settings.keys[key] === e.code) stop()
    },
    opts,
  )
  window.addEventListener('blur', stop, opts)
  window.addEventListener('pagehide', stop, opts)
  document.addEventListener('visibilitychange', stop, opts)
  const pad = document.createElement('div')
  pad.id = 'voice-pad'
  for (const [channel, label] of [
    ['speak', 'Voix'],
    ['radio', 'Radio'],
  ]) {
    const b = document.createElement('button')
    b.textContent = label
    b.addEventListener('pointerdown', (e) => {
      b.setPointerCapture(e.pointerId)
      start(channel)
    })
    b.addEventListener('lostpointercapture', stop)
    pad.append(b)
  }
  if (!listenOnly) document.querySelector('#mission')?.append(pad)
  return {
    play,
    stop,
    controls,
    dispose() {
      stop()
      for (const sound of pending.keys()) sound.stop()
      pending.clear()
      listeners.abort()
      pad.remove()
    },
  }
}
