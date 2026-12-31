import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { batch } from './world-batch.mjs'
import { bulkheads, furniture } from './hangar.mjs'
import { paint, weathering } from './cabin-finish.mjs'
import { parkedModel } from './fleet-art.mjs'

let berths
export async function prepareAnnex() {
  berths ??= (await new GLTFLoader().loadAsync(new URL('./art/bunks.glb', import.meta.url).href)).scene
}
function separate(mesh) {
  // L'annexe peut être détruite lorsque le groupe quitte le refuge.
  // Conserver le modèle chargé pour la visite suivante.
  mesh.traverse((part) => {
    if (!part.isMesh) return
    part.material = part.material.clone()
    part.geometry = part.geometry.clone()
  })
  return mesh
}
export function annex(root, maps, random) {
  const bay = new T.Group()
  root.add(bay)
  const { box, beam, wall, quad, pipe, flush } = batch(bay, maps)
  const ink = 0x19272c,
    rust = 0xb65329,
    alloy = 0x9aabad,
    ivory = 0xddd4bd,
    steel = 0x48555a,
    yellow = 0xf6b148,
    sea = 0x225960
  function sign(x, y, z, angle, text, color = '#e59043', w = 3, h = 0.6) {
    const key = 'sign' + text
    const tex = (maps[key] = paint(768, 144, (c) => {
      c.fillStyle = '#172226'
      c.fillRect(0, 0, 768, 144)
      c.fillStyle = color
      c.fillRect(0, 0, 26, 144)
      c.fillRect(739, 0, 29, 144)
      c.font = 'bold 82px "Barlow Condensed",sans-serif'
      c.textAlign = 'center'
      c.fillStyle = '#f6ebcf'
      c.fillText(text, 384, 101, 678)
      weathering(c, random, 20)
    }))
    const plate = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }))
    plate.position.set(x, y, z)
    plate.rotation.y = angle
    bay.add(plate)
  }
  sign(6.98, 2.55, 5.49, -Math.PI / 2, '↓   HANGAR', undefined, 2.62, 0.55)
  sign(0, 2.24, 7.78, Math.PI, '↓   HANGAR')
  sign(40, 2.57, 9.8, Math.PI, '↑   ARMURERIE')
  quad(
    [
      [28, 0, 10],
      [52, 0, 10],
      [52, 0, -10],
      [28, 0, -10],
    ],
    0xb0a99e,
    'tile',
    10,
    8,
  )
  box(40, 5.8, 0, 25, 0.31, 20.5, ink, 0, 0, 0, 'panel')
  for (const [x, z, w, d] of [
    [28, 0, 0.22, 20],
    [52, 0, 0.22, 20],
    [40, 10, 24, 0.22],
    [40, -10, 24, 0.22],
    ...bulkheads,
  ]) {
    box(x, 2.8, z, w, 5.6, d, steel, 0, 0, 0, 'panel')
    for (const [y, h, c] of [
      [0.5, 1, sea],
      [1.08, 0.086, yellow],
      [0.09, 0.18, ink],
      [3.45, 0.12, alloy],
    ]) {
      box(x, y, z, w + 0.038, h, d + 0.038, c)
    }
  }
  for (let x = 29; x < 53; x += 2) {
    box(x, 5.29, 0, 0.11, 0.34, 20, steel)
    if (x % 4 === 1) continue
    for (const z of [-6, 0, 6]) {
      box(x, 4.83, z, 0.39, 0.18, 2.92, ink)
      box(x, 4.705, z, 0.28, 0.09, 2.84, 0xffe0ae, 0, 0, 0, 'lit')
      for (const s of [-1, 1]) pipe(x, 5.13, z + s * 1.25, 0.029, 0.65, alloy)
    }
  }
  for (const x of [35, 45]) {
    for (const z of [-9, -4.5, 1, 6.2, 9]) {
      box(x, 2.7, z, 0.3, 5.4, 0.29, steel)
      for (let i = 0; i < 8; i++) box(x, 0.21 + i * 0.224, z, 0.31, 0.213, 0.31, i % 2 ? yellow : ink)
    }
    for (const i of [-1, 0, 1])
      beam(x + i * 0.27, 4.07, -9.9, x + i * 0.27, 4.07, 9.9, 0.14, i ? rust : alloy, 0.14, '', true)
  }
  for (const [x, z, title] of [
    [35, -3.6, '01  DORTOIR'],
    [45, -4.1, '02  GARAGE'],
    [35, 4.52, '03  MARCHÉ'],
    [45, 5.8, '04  ARCHIVES'],
  ]) {
    const s = x < 40 ? 1 : -1
    sign(x + 0.2 * s, 2.62, z, (s * Math.PI) / 2, title, '#80c9b6', 2.68, 0.56)
    box(x, 3.155, z, 0.34, 1.72, 4.04, ink)
    box(x, 2.245, z, 0.43, 0.06, 2.72, 0x9effdc, 0, 0, 0, 'lit')
    box(x, 0.01, z, 2.41, 0.016, 0.064, yellow)
  }
  for (let i = -5; i < 7; i++) {
    for (const x of [37.8, 42.2]) box(x, 0.012, i * 1.33, 0.056, 0.02, 0.97, ivory)
  }
  for (const [x, z] of furniture.slice(0, 3)) {
    if (!berths) continue
    const model = separate(berths.clone())
    model.position.set(x, 0, z)
    bay.add(model)
    box(x, 0.009, z, 1.39, 0.014, 2.46, ink)
  }
  const rescue = parkedModel('truck')
  if (rescue) {
    rescue.position.set(48, 0.02, -6.1)
    rescue.rotation.y = Math.PI
    bay.add(separate(rescue))
  }
  sign(48, 3.07, -9.81, 0, 'PARC  /  02')
  for (let i = 0; i < 20; i++) {
    box(51.34, 0.14 + i * 0.132, -3.2, 1.08, 0.112, 2.74, i % 5 === 0 ? rust : steel)
  }
  for (const x of [46.37, 49.63]) {
    box(x, 1.58, -6.44, 0.31, 3.16, 0.52, yellow)
    box(x, 0.14, -6.44, 0.73, 0.28, 0.84, ink)
    for (const dz of [-0.95, 0.95]) box(x, 1.25, -6.44 + dz, 0.45, 0.41, 0.56, ink)
  }
  for (const [x, z, w, d] of [furniture[3], furniture[4], furniture[6], furniture[8]]) {
    box(x, 0.53, z, w - 0.14, 1.06, d - 0.14, ink)
    box(x, 1.09, z, w, 0.14, d, alloy)
    box(x, 0.99, z, w, 0.068, d, rust)
    for (let i = 0; i < Math.floor(w / 0.37); i++)
      box(x - w / 2 + 0.25 + i * 0.37, 0.55, z, 0.324, 0.67, d - 0.105, steel)
  }
  sign(40, 3.14, -9.72, 0, 'POSTE DE COMMANDEMENT', undefined, 5, 0.72)
  sign(31.6, 2.57, -9.72, 0, 'REPOS  /  B', undefined, 3, 0.54)
  sign(32, 2.47, 9.69, Math.PI, 'REMNANTS')
  sign(48, 2.47, 9.69, Math.PI, 'TABLEAU D’HONNEUR')
  for (const x of [38.5, 40, 41.5]) {
    box(x, 1.55, -6.66, 0.075, 0.83, 0.08, steel)
    box(x, 1.81, -6.66, 1.36, 0.78, 0.084, ink)
    box(x, 1.81, -6.61, 1.263, 0.675, 0.02, 0x103d43, 0, 0, 0, 'lit')
    for (let i = 0; i < 30; i++)
      box(x - 0.558 + i * 0.038, 1.76, -6.59, 0.018, random() * 0.38, 0.013, 0x8be1c9, 0, 0, 0, 'lit')
  }
  maps.bayPlan = paint(1024, 512, (c) => {
    c.fillStyle = '#112c32'
    c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 190; i++) {
      c.fillStyle = i % 6 ? '#6f9188' : '#ba8c49'
      c.fillRect(
        9 + Math.floor(random() * 27) * 37,
        8 + Math.floor(random() * 14) * 35,
        random() * 18 + 11,
        random() * 19 + 9,
      )
    }
    c.lineWidth = 3
    c.strokeStyle = '#ef9744'
    c.beginPath()
    c.moveTo(32, 212)
    c.lineTo(412, 212)
    c.lineTo(560, 72)
    c.lineTo(772, 328)
    c.stroke()
    weathering(c, random)
  })
  quad(
    [
      [38, 1.19, -4.99],
      [42, 1.19, -4.99],
      [42, 1.19, -6.92],
      [38, 1.19, -6.92],
    ],
    ivory,
    'bayPlan',
  )
  for (let i = 0; i < 7; i++) {
    const x = 45.9 + i * 0.7
    box(x, 1.2, 8.53, 0.38, 0.12, 0.38, ink)
    pipe(x, 1.43, 8.52, 0.073, 0.44, alloy)
    for (let j = 0; j < 4; j++)
      pipe(x, 1.54 + j * 0.055, 8.52, 0.14 + j * 0.034, 0.056, j === 3 ? ivory : yellow)
    box(30.47 + i * 0.5, 1.34, 8, 0.42, 0.35 + random() * 0.33, 0.63, i % 2 ? rust : sea)
    box(30.47 + i * 0.5, 1.39, 7.67, 0.23, 0.11, 0.019, ivory)
  }
  const lights = []
  for (const [x, z, color] of [
    [32, -5, 0xfeb86d],
    [40, -5, 0x9bcceb],
    [48, -4, 0xf7c691],
    [40, 5, 0xffb066],
  ]) {
    const light = new T.PointLight(color, 62, 12, 1.74)
    light.position.set(x, 3.7, z)
    bay.add(light)
    lights.push(light)
  }
  flush()
  return (game) => {
    bay.visible = !!game?.gathering
    lights.forEach((l) => (l.visible = game?.player.x > 20))
  }
}
