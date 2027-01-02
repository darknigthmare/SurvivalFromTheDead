import { $, icon } from './brand.mjs'
import { clamp } from './sim-space.mjs'

const taps = [
  'use',
  'jump',
  'heal',
  'reload',
  'melee',
  'ration',
  'decoy',
  'build',
  'antidote',
  'tablet',
  'aid',
  'carry',
  'grenade',
  'swap',
  'flare',
]
export class Controls {
  constructor(canvas, settings, pause) {
    this.settings = settings
    this.canvas = canvas
    this.mobile = matchMedia('(pointer:coarse)').matches
    this.clear()
    const touch = $('#touch')
    touch.hidden = !this.mobile
    if (this.mobile)
      touch.innerHTML =
        '<div id="stick"><i></i></div>' +
        [
          ['fire', 'Crosshair', 'Tirer'],
          ['aim', 'Focus', 'Viser'],
          ['jump', 'ArrowUp', 'Sauter'],
          ['use', 'Hand', 'Interagir'],
          ['melee', 'Swords', 'Frapper'],
          ['grenade', 'Bomb', 'Lancer l’engin'],
          ['swap', 'Repeat', 'Changer d’arme'],
          ['flare', 'Flame', 'Fusée éclairante'],
          ['heal', 'Cross', 'Soin'],
          ['aid', 'Cross', 'Comprimer la plaie du coéquipier'],
          ['reload', 'RotateCw', 'Recharger'],
          ['map', 'Map', 'Carte'],
          ['view', 'Eye', 'Changer de vue'],
          ['bag', 'Package', 'Sac'],
          ['leanLeft', 'ArrowLeft', 'Se pencher à gauche'],
          ['leanRight', 'ArrowLeft', 'Se pencher à droite'],
          ['listen', 'Volume2', 'Écouter la balise'],
          ['crouch', 'ArrowDown', 'S’accroupir ou se relever'],
          ['inspect', 'Radio', 'Consulter le terminal'],
          ['torch', 'Flashlight', 'Lampe tactique'],
        ]
          .map(([k, i, l]) => `<button data-control="${k}" aria-label="${l}">${icon(i)}</button>`)
          .join('')
    this.aid = touch.querySelector("[data-control='aid']")
    if (this.aid) this.aid.hidden = true
    this.optional = ['swap', 'flare'].map((k) => touch.querySelector(`[data-control='${k}']`))
    for (const b of this.optional) if (b) b.hidden = true
    const handle = (a, flag) => {
      if (flag) {
        if (a === 'crouch') this.crouch = !this.crouch
        if (a === 'sprint' || a === 'jump') this.crouch = false
        if (a === 'map' || a === 'bag') return pause(a)
        if (a === 'inspect' && settings.diegetic) this.inspect = !this.inspect
        if (a === 'use' && this.inspect && settings.diegetic) {
          this.cycle = true
          return
        }
        if (['aim', 'fire', 'reload', 'heal', 'tablet', 'antidote', 'aid', 'melee', 'grenade', 'swap', 'flare'].includes(a)) this.inspect = false
        if (a === 'view') settings.third = !settings.third
        if (a === 'torch') this.torch = !this.torch
        if (taps.includes(a)) this.press[a] = true
      }
      this.hold[a] = flag
    }
    touch.addEventListener('click', (e) => {
      const control = e.target.closest('button')?.dataset.control
      if (this.active && (control === 'map' || control === 'bag')) handle(control, true)
    })
    const key = (e) => {
      if (!this.active || e.defaultPrevented) return
      const down = e.type === 'keydown'
      if (down && e.repeat) return
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (down) {
          e.preventDefault()
          pause()
        }
        return
      }
      const a = Object.keys(settings.keys).find((k) => settings.keys[k] === e.code)
      if (a) {
        e.preventDefault()
        handle(a, down)
      }
      if (e.code.startsWith('Arrow')) this.hold[e.code] = down
    }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', () => {
      if (this.active) pause()
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.active) pause()
    })
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === canvas) {
        if (!this.active) document.exitPointerLock()
        else this.locked = true
      } else if (this.locked && this.active) pause()
    })
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    canvas.addEventListener('mousedown', (e) => {
      if (!this.active) return
      if (!this.locked) this.lock()
      this.inspect = false
      if (e.button === 0) {
        this.hold.fire = true
        this.press.fire = true
      }
      if (e.button === 2) this.hold.aim = true
    })
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.hold.fire = false
      if (e.button === 2) this.hold.aim = false
    })
    document.addEventListener('mousemove', (e) => {
      if (this.active && (this.locked || e.target === canvas)) this.turn(e.movementX, e.movementY)
    })
    touch.addEventListener('pointerdown', (e) => {
      if (!this.active) return
      const a = e.target.closest('button')?.dataset.control
      if (a === 'map' || a === 'bag') return
      e.preventDefault()
      const kind = a || (e.clientX < innerWidth * 0.42 ? 'move' : 'look')
      const pointer = { kind, x: e.clientX, y: e.clientY }
      this.fingers.set(e.pointerId, pointer)
      touch.setPointerCapture(e.pointerId)
      if (kind === 'move') {
        $('#stick').style.left = e.clientX + 'px'
        $('#stick').style.top = e.clientY + 'px'
      } else if (kind === 'aim') handle(kind, !this.hold.aim)
      else if (a) {
        handle(kind, true)
        if (a === 'fire') this.press.fire = true
      }
    })
    touch.addEventListener('pointermove', (e) => {
      const f = this.fingers.get(e.pointerId)
      if (!f) return
      const dx = e.clientX - f.x,
        dy = e.clientY - f.y
      if (f.kind === 'move') {
        const ratio = Math.max(Math.hypot(dx, dy), 40)
        this.axis = [dx / ratio, -dy / ratio]
        this.hold.sprint = dy < -52
        $('#stick i').style.transform = `translate(${(dx * 40) / ratio}px,${(dy * 40) / ratio}px)`
      } else if (f.kind === 'look' || f.kind === 'fire') {
        this.turn(dx * 2, dy * 2)
        f.x = e.clientX
        f.y = e.clientY
      }
    })
    touch.addEventListener('lostpointercapture', (e) => {
      const f = this.fingers.get(e.pointerId)
      if (!f) return
      if (f.kind === 'move') this.resetStick()
      else if (f.kind !== 'aim') handle(f.kind, false)
      this.fingers.delete(e.pointerId)
    })
  }
  resetStick() {
    this.axis = [0, 0]
    this.hold.sprint = false
    $('#stick')?.removeAttribute('style')
    $('#stick i')?.removeAttribute('style')
  }
  turn(x, y) {
    const factor = (0.0005 + 0.000035 * this.settings.sensitivity) * (1 - 0.5 * this.player.aim)
    this.player.yaw -= x * factor
    this.player.pitch = clamp(this.player.pitch - y * factor, -1.47, 1.47)
  }
  clear() {
    this.inspect = this.cycle = this.crouch = false
    this.active = false
    this.press = {}
    this.hold = {}
    this.fingers = new Map()
    this.resetStick()
    this.locked = false
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
  }
  lock() {
    if (!this.mobile && !this.locked) {
      try {
        this.canvas.requestPointerLock?.()?.catch(() => {})
      } catch {}
    }
  }
  sample() {
    const down = (k) => (this.hold[k] ? 1 : 0)
    if (this.hold.ArrowRight || this.hold.ArrowLeft || this.hold.ArrowUp || this.hold.ArrowDown)
      this.turn(12 * (down('ArrowRight') - down('ArrowLeft')), 10 * (down('ArrowDown') - down('ArrowUp')))
    const input = {
      forward: down('forward') - down('back') + this.axis[1],
      right: down('right') - down('left') + this.axis[0],
      sprint: this.hold.sprint,
      lean: down('leanRight') - down('leanLeft'),
      crouch: this.crouch && !this.hold.sprint,
      aim: this.hold.aim,
      fire: this.hold.fire,
      ...this.press,
    }
    this.press = {}
    return input
  }
}
