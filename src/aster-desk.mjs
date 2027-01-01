import * as T from 'three'
import { records } from './aster-record.mjs'

// Two plastic sleeves and a printed sheet on the edge of the infirmary
// workbench. Update the texture only when the returning crew changes.
export function admissions(root, maps) {
  let rack, canvas, last
  function mount() {
    rack = new T.Group()
    rack.name = 'Saint-Roch · admissions'
    root.add(rack)
    rack.position.set(5.8, 1.256, -3.912)
    rack.rotation.x = -0.26
    canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 384
    const map = (maps.admissions = new T.CanvasTexture(canvas))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const folder = new T.Mesh(
      new T.BoxGeometry(1.256, 0.48, 0.052),
      new T.MeshStandardMaterial({ color: 0x193534, roughness: 0.65 }),
    )
    const card = new T.Mesh(new T.PlaneGeometry(1.2, 0.45), new T.MeshBasicMaterial({ map }))
    card.position.z = 0.027
    rack.add(folder, card)
    for (const s of [-1, 1]) {
      const clip = new T.Mesh(
        new T.BoxGeometry(0.128, 0.032, 0.066),
        new T.MeshStandardMaterial({ color: 0x92a39d, metalness: 0.34 }),
      )
      clip.position.set(0.298 * s, 0.231, 0.001)
      rack.add(clip)
    }
  }
  return (g) => {
    if (g?.ward === last) return
    last = g?.ward
    const list = records(last)
    if (!rack && !list.length) return
    if (!rack) mount()
    rack.visible = !!list.length
    if (!rack.visible) return
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#213535'
    ctx.fillRect(0, 0, 1024, 384)
    for (const [i, r] of list.entries()) {
      ctx.save()
      ctx.translate(516 * i, 0)
      ctx.fillStyle = '#e7e4cc'
      ctx.fillRect(0, 0, 508, 384)
      ctx.fillStyle = '#21524e'
      ctx.fillRect(0, 0, 508, 69)
      ctx.font = 'bold 25px monospace'
      ctx.fillStyle = '#e6f4ee'
      ctx.fillText('SAINT-ROCH  /  ASTER 07', 22, 46)
      ctx.fillStyle = '#243332'
      ctx.font = 'bold 44px sans-serif'
      ctx.fillText(r.name, 22, 123)
      ctx.font = 'bold 25px monospace'
      ctx.fillText('LIT ' + r.litter + '     N° ' + r.id, 22, 162)
      ctx.fillStyle = '#a34428'
      ctx.fillRect(22, 181, 450, 3)
      ctx.font = 'bold 27px sans-serif'
      ctx.fillText(r.injury, 22, 228, 460)
      ctx.fillStyle = '#243332'
      ctx.font = 'bold 21px monospace'
      ctx.fillText('EFFETS SOUS SCELLÉS', 22, 287)
      ctx.font = '25px sans-serif'
      ctx.fillText(r.bag, 22, 332, 460)
      ctx.restore()
    }
    maps.admissions.needsUpdate = true
  }
}
