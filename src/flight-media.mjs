import * as T from 'three'
import { paint, randomSource } from './world-art.mjs'

// A single chart of original placards and headrest covers, drawn at boot.
// Each placard is one of 16 equal strips in a 512 × 2048 canvas.
export function signage() {
  const panels = [
    ['#e5e3d9', '#134351', 'MASSILIA   /   LIGNES'],
    ['#253c45', '#efece3', 'GILET SOUS LE SIÈGE'],
    ['#0c6d51', '#f0ffeb', 'SORTIE    1'],
    ['#14745d', '#f0ffeb', 'SORTIE    2'],
    ['#4b231a', '#ffbc47', '2    BLOQUÉE'],
    ['#343b42', '#e2e4e6', 'ML   218'],
    ['#9a2c28', '#ffefe0', 'EXTINCTEUR'],
    ['#343638', '#ffba41', 'ATTACHEZ VOS CEINTURES'],
    ['#d9dad9', '#94291d', 'ACCÈS RÉSERVÉ'],
    ['#185365', '#ddf1f0', 'M A S S I L I A'],
    ['#8d3322', '#ffecb6', 'DÉPRESSURISATION'],
    ['#123530', '#b7ffe6', '↑    1    AVANT'],
    ['#3b3b40', '#d3c8b3', 'VESTIAIRE'],
    ['#f3bf59', '#1d333c', 'ISSUE  DE  SECOURS'],
    ['#364647', '#ffffff', 'POSTE DE PILOTAGE'],
    ['#1a6251', '#e6efe2', '←     SORTIE     →'],
  ]
  const map = paint(512, 2048, (c, w) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    panels.forEach(([bg, fg, text], i) => {
      const y = i * 128
      c.fillStyle = bg
      c.fillRect(0, y, w, 128)
      c.fillStyle = fg
      c.font = 'bold 69px Arial,sans-serif'
      c.fillText(text, 256, y + 67, 464)
      c.globalAlpha = 0.5
      c.fillRect(14, y + 11, 484, 2)
      c.fillRect(14, y + 115, 484, 2)
      c.globalAlpha = 1
    })
  })
  map.anisotropy = 4
  return map
}

export function upholstery() {
  const random = randomSource(218)
  const map = paint(512, 512, (c, w, h) => {
    const pixels = c.createImageData(w, h)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const n = 4 * (i + j * w)
        const rib = Math.sin((i + j) * 1.57) * 12
        const star = (i + j) % 36 < 2 || Math.abs(i - j) % 36 < 2 ? 20 : 0
        const weave = 190 + rib + star + random() * 36 + Math.sin(j * 0.47) * 6
        pixels.data[n] = pixels.data[n + 1] = pixels.data[n + 2] = weave
        pixels.data[n + 3] = 255
      }
    c.putImageData(pixels, 0, 0)
    c.strokeStyle = '#c8c8c898'
    c.lineWidth = 2
    c.setLineDash([6, 3])
    c.strokeRect(17, 17, 478, 478)
  })
  map.anisotropy = 4
  return map
}

export function plume() {
  const random = randomSource(957)
  return paint(192, 192, (c) => {
    for (let i = 0; i < 104; i++) {
      const a = 2 * Math.PI * random(),
        d = random() ** 1.5 * 62,
        r = 12 + random() * 22
      const x = 96 + d * Math.sin(a),
        y = 96 + d * Math.cos(a)
      const v = c.createRadialGradient(x, y, 0, x, y, r)
      v.addColorStop(0, '#ffffff82')
      v.addColorStop(1, '#eee7e500')
      c.fillStyle = v
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
  })
}

export function animatedSign(group, map, i, w, h, always = false) {
  const plane = new T.PlaneGeometry(w, h)
  const material = always ? new T.MeshBasicMaterial({ map }) : new T.MeshLambertMaterial({ map })
  const mesh = new T.Mesh(plane, material)
  group.add(mesh)
  let shown = -1
  const original = plane.attributes.uv.clone()
  mesh.userData.select = (index) => {
    if (index === shown) return
    shown = index
    const uv = plane.attributes.uv
    for (let p = 0; p < 4; p++)
      uv.setXY(p, 0.01 + 0.98 * original.getX(p), (15 - index + 0.02 + 0.96 * original.getY(p)) / 16)
    uv.needsUpdate = true
  }
  mesh.userData.select(i)
  return mesh
}
