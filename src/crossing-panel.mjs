import * as T from 'three'
import { pilot } from './crossing.mjs'

// Affichage du manifeste sur le coffret lui-même. Pas de nouvelle texture au
// fil des images, le canevas n'est actualisé qu’à un changement de la file.
export function pierMonitor(marks, z) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 304
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  const monitor = new T.Mesh(
    new T.PlaneGeometry(0.498, 0.295),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  )
  monitor.position.set(pilot.x, 1.24, z - 1.128)
  marks.add(monitor)
  let last
  return (g) => {
    monitor.visible = !!(g && !g.crossing)
    if (!monitor.visible) return
    const order = g.muster ?? []
    const slots = g.mates ? g.mates.length + 1 : 1
    const key = slots + '/' + order.join(',')
    if (key === last) return
    last = key
    const fill = (text, x, y, size, color = '#ddf2eb') => {
      ctx.font = 'bold ' + size + 'px Arial,sans-serif'
      ctx.fillStyle = color
      ctx.fillText(text, x, y)
    }
    const ink = '#0b2327',
      mint = '#84e5cd',
      orange = '#ffc086'
    const grad = ctx.createLinearGradient(0, 0, 350, 490)
    grad.addColorStop(0, '#1c474a')
    grad.addColorStop(1, '#04171c')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 304)
    ctx.fillStyle = mint
    ctx.fillRect(18, 16, 70, 53)
    fill('16', 28, 59, 48, ink)
    fill('VEDETTE', 106, 58, 43)
    fill('VHF', 393, 56, 38, mint)
    ctx.strokeStyle = '#7badab'
    ctx.lineWidth = 2
    ctx.strokeRect(20, 88, 472, 140)
    if (slots === 1) {
      fill('BALISE', 41, 157, 60)
      fill('CHARGEMENT AU LARGE', 42, 201, 30, mint)
      fill('95', 370, 164, 72, orange)
    } else {
      const titles = ['BARRE', 'MOTEUR', 'VIGIE', 'VIGIE']
      for (let i = 0; i < slots; i++) {
        const x = 27 + (465 * (i + 0.5)) / slots
        ctx.textAlign = 'center'
        fill(order[i] == null ? '–' : 'J' + (order[i] + 1), x, 161, 68, order[i] == null ? '#729092' : mint)
        fill(titles[i], x, 203, 25, order[i] == null ? '#acd5cc' : orange)
      }
      ctx.textAlign = 'left'
    }
    fill(slots === 1 ? 'PRENDRE LA BARRE' : 'EMBARQUEMENT', 24, 282, 37, orange)
    if (slots > 1) fill(order.length + '/' + slots, 420, 282, 38)
    ctx.fillStyle = '#15373730'
    for (let i = 0; i < 304; i += 5) ctx.fillRect(0, i, 512, 1)
    map.needsUpdate = true
  }
}
