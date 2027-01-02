import {
  createElement,
  MapPin,
  ChevronsRight,
  ChevronRight,
  ChevronDown,
  Settings,
  Volume2,
  VolumeX,
  Keyboard,
  NotebookText,
  Maximize,
  Minimize,
  Skull,
  Check,
  X,
  Biohazard,
  Shield,
  Cross,
  Pause,
  Crosshair,
  Focus,
  Swords,
  Bomb,
  Repeat,
  Flame,
  Hand,
  RotateCw,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
  Menu,
  Plane,
  Package,
  Map,
  ArrowLeft,
  Eye,
  Flashlight,
  Radio,
  ShieldAlert,
  Users,
  ShieldHalf,
  Hammer,
} from 'lucide'
const icons = {
  MapPin,
  ChevronsRight,
  ChevronRight,
  ChevronDown,
  Settings,
  Volume2,
  VolumeX,
  Keyboard,
  NotebookText,
  Maximize,
  Minimize,
  Skull,
  Check,
  X,
  Biohazard,
  Shield,
  Cross,
  Pause,
  Crosshair,
  Focus,
  Swords,
  Bomb,
  Repeat,
  Flame,
  Hand,
  RotateCw,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
  Menu,
  Plane,
  Package,
  Map,
  ArrowLeft,
  Eye,
  Flashlight,
  Radio,
  ShieldAlert,
  Users,
  ShieldHalf,
  Hammer,
}
export const $ = (sel) => document.querySelector(sel)
export const icon = (name) =>
  createElement(icons[name], { 'aria-hidden': 'true', 'stroke-width': 1.85 }).outerHTML
export const credit =
  '<svg aria-hidden="true" class="credit" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M12 0 23 6v12l-11 6-11-6V6zm0 2.4L3 7.2v9.6l9 4.8 9-4.8V7.2zM18 7.7l-6-3.1-7 4v6.8l7 4 6-3.1v-3L12 16l-4-2v-4l4-2 6 2.8z"/></svg>'
const chute =
  '<svg viewBox="0 0 44 44" fill="currentColor" aria-hidden="true"><path d="M2 19C3 8 11 2 22 2S41 8 42 19l-5-3-4 3-5-3-6 3-6-3-5 3-4-3zM17 33h10v8H17z"/><path d="m4 20 15 15-7-15m28 0L25 35l7-15M22 21v13" stroke="currentColor" stroke-width="2" fill="none"/></svg>'
export const modeIcon = (mode) =>
  mode === 'classic'
    ? chute
    : icon(
        {
          factions: 'Users',
          zero: 'ShieldAlert',
          infected: 'Biohazard',
          rescue: 'Radio',
          endless: 'Skull',
          coop: 'Users',
          siege: 'ShieldHalf',
          horde: 'Biohazard',
          signal: 'Radio',
          alps: 'Map',
          earth: 'MapPin',
          tokyo: 'MapPin',
          paris: 'Map',
          bunker: 'ShieldAlert',
          hardcore: 'ShieldAlert',
        }[mode] || 'Skull',
      )
export function initArt() {
  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
  // Use one stippled alpha mask for the worn paint on the title and insignia.
  const c = document.createElement('canvas'),
    ctx = c.getContext('2d')
  c.width = 1100
  c.height = 630
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.globalCompositeOperation = 'destination-out'
  const rnd = Math.random
  for (let n = 0; n < 2500; n++) {
    const x = rnd() * 1100,
      y = rnd() * 630,
      r = 1 + Math.pow(rnd(), 6) * 5
    for (let i = 0; i < 16; i++) {
      const d = rnd() * 12,
        size = r * rnd()
      ctx.globalAlpha = rnd() * 0.96
      ctx.fillRect(x + (rnd() - 0.5) * d * r, y + (rnd() - 0.5) * d * r, size, size * rnd())
    }
  }
  for (let n = 0; n < 650; n++) {
    ctx.globalAlpha = rnd() * 0.45
    ctx.fillRect(rnd() * 1100, rnd() * 630, 1, rnd() * 50)
  }
  document.documentElement.style.setProperty('--worn', `url(${c.toDataURL()})`)
  for (let n = 0; n < 52; n++) {
    const el = document.createElement('i')
    el.style.cssText = `left:${rnd() * 100}%;top:${32 + rnd() * 90}%;height:${0.5 + rnd() * 1.5}px;width:${1 + rnd() * 4}px;animation-duration:${6 + rnd() * 10}s;animation-delay:-${rnd() * 16}s`
    $('.embers').append(el)
  }
  $('#lobby').addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    $('#cover').style.setProperty('--mx', (0.5 - e.clientX / innerWidth) * 1 + '%')
    $('#cover').style.setProperty('--my', (0.5 - e.clientY / innerHeight) * 1 + '%')
  })
}
