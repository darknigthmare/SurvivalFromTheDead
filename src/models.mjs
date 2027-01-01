import { tray } from './loot-art.mjs'
import { lidAngle } from './reach-anchor.mjs'
import * as THREE from 'three'
import { Assembly, shadow, tint } from './models-geometry.mjs'
import { Surface, surfaceMap, metal as plate, nylon } from './models-surface.mjs'
export { createActor } from './models-actors.mjs'
export { createWeapon } from './models-weapons.mjs'

// Field cases have the same silhouette and latches, but each carries
// its own relief symbol. They stay identifiable without colour cues.
const cases = {
  supply: { body: 0x346460, mark: 0x60ffe8 },
  medical: { body: 0x8e3833, mark: 0xff675e },
  ammo: { body: 0x425344, mark: 0xb9ec6e },
  treasure: { body: 0x835126, mark: 0xffb235 },
}
const caseGeometry = new Map()
const laminate = new THREE.MeshPhongMaterial({
  vertexColors: true,
  map: surfaceMap(),
  specular: 0x414345,
  shininess: 18,
})
const indicator = new THREE.MeshBasicMaterial({ vertexColors: true })
const black = 0x1b2225,
  metal = 0x64706c,
  ivory = 0xd7d5b9

function buildCase(kind) {
  const { body, mark } = cases[kind]
  const g = new Surface(plate),
    lid = new Surface(plate),
    beacon = new Assembly()
  // The foam tray sits below the hinge. Keep an actual opening above it.
  g.rail(black, 0, 0.082, 0, 0.811, 0.16, 0.455, 0.031)
  g.rail(body, 0, 0.101, 0, 0.815, 0.119, 0.466, 0.027)
  for(const s of [-1,1]){
    g.box(body,s*.394,.207,0,.027,.161,.466)
    g.box(black,s*.391,.281,0,.041,.016,.464)
    g.box(body,0,.207,s*.221,.776,.161,.022)
    g.box(black,0,.278,s*.207,.779,.022,.032)
  }
  g.tile=nylon
  g.box(0x282926,0,.158,0,.764,.018,.408)
  g.tile=plate
  lid.rail(0x232621,0,.293,0,.725,.018,.393,.008)
  for(let n=0;n<11;n++)lid.box(n%2?0x434945:0x393e3a,(n-5)*.064,.281,0,.051,.011,.351)
  lid.rail(tint(body, 1.3), 0, 0.353, 0, 0.821, 0.119, 0.468, 0.025)
  lid.rail(black, 0, 0.401, 0, 0.284, 0.037, 0.119)
  lid.box(metal, 0, 0.421, 0, 0.23, 0.015, 0.069)
  function trim(c,x,y,depthFromCentre,w,h,d,bevel){
     for(const sign of [-1,1])g.rail(c,x,y,sign*(d*.5-.011+depthFromCentre),w,h,.022,bevel)
  }
  for (const s of [-1, 1]) {
    const x = s * 0.322
    g.tile = nylon
    trim(black, x, 0.143, 0, 0.095, 0.286, 0.49, 0.014)
    g.tile = plate
    trim(metal, x, 0.144, 0, 0.048, 0.29, 0.498, 0.009)
    trim(body, x, 0.164, 0, 0.044, 0.197, 0.505)
    lid.rail(black, x, 0.308, 0, 0.071, 0.104, 0.528)
    lid.rail(metal, x, 0.311, 0, 0.054, 0.072, 0.539)
    g.rail(black, s * 0.414, 0.23, 0, 0.019, 0.076, 0.246)
    g.rail(metal, s * 0.432, 0.23, 0, 0.031, 0.042, 0.208)
    lid.rail(mark, s * 0.236, 0.349, 0, 0.044, 0.133, 0.478)
    for (const z of [-1, 1]) {
      g.rail(black, s * 0.319, 0.295, z * 0.272, 0.037, 0.036, 0.012)
      g.tube(metal, [s * 0.319, 0.295, z * 0.275], [s * 0.319, 0.295, z * 0.282], 0.011)
      g.tube(black, [s * 0.319, 0.295, z * 0.282], [s * 0.319, 0.295, z * 0.284], 0.005, 6)
    }
    for (let i = 0; i < 4; i++)
      trim(tint(body, 0.69), s * (0.167 + i * 0.026), 0.164, 0, 0.013, 0.176, 0.481)
  }
  trim(tint(body, 0.5), 0, 0.168, 0, 0.336, 0.191, 0.479, 0.032)
  if (kind === 'medical') {
    trim(ivory, 0, 0.168, 0, 0.053, 0.147, 0.484)
    trim(ivory, 0, 0.168, 0, 0.147, 0.053, 0.486)
  } else if (kind === 'supply') {
    for (let i = 0; i < 2; i++)
      for (const s of [-1, 1]) {
        const y = 0.149 + i * 0.057
        for (const d of [-1, 1])
          g.tube(mark, [s * 0.083, y - 0.024, d * 0.242], [0, y + 0.016, d * 0.242], 0.012, 4)
      }
  } else if (kind === 'ammo') {
    for (let i = -1; i <= 1; i++) {
      trim(mark, i * 0.053, 0.151, 0, 0.033, 0.081, 0.485)
      trim(ivory, i * 0.053, 0.205, 0, 0.019, 0.026, 0.485)
    }
  } else {
    trim(mark, 0, 0.148, 0, 0.162, 0.065, 0.486)
    trim(ivory, 0, 0.208, 0, 0.09, 0.033, 0.486)
  }
  // The tracking strobe sits inside a protective ring on the lid.
  lid.tube(black, [0, 0.423, 0], [0, 0.451, 0], 0.062, 12)
  lid.tube(metal, [0, 0.451, 0], [0, 0.465, 0], 0.057, 12)
  beacon.tube(tint(mark, 1.42), [0, 0.465, 0], [0, 0.505, 0], 0.048, 12, 0.04)
  beacon.box(tint(mark, 0.81), 0, 0.286, 0, 0.422, 0.009, 0.479)
  for (const s of [-1, 1]) {
    lid.rail(black, s * 0.322, 0.359, 0, 0.084, 0.144, 0.49)
    lid.rail(metal, s * 0.322, 0.362, 0, 0.036, 0.145, 0.49)
    g.tube(metal, [s * 0.11, 0.286, -0.223], [s * 0.31, 0.286, -0.223], 0.023, 8)
  }
  return { shell: g.build(0.55), cover: lid.build(0.55), light: beacon.build() }
}

export function createCrate(kind = 'supply') {
  if (!caseGeometry.has(kind)) caseGeometry.set(kind, buildCase(kind))
  const { shell, cover, light } = caseGeometry.get(kind)
  const group = new THREE.Group()
  const lit = new THREE.Mesh(light, indicator)
  const box = new THREE.Mesh(shell, laminate)
  box.castShadow = box.receiveShadow = true
  const hinge = new THREE.Group(),
    panel = new THREE.Mesh(cover, laminate)
  hinge.name = 'charnière'
  hinge.position.set(0, 0.29, -0.23)
  panel.position.copy(hinge.position).negate()
  lit.position.copy(panel.position)
  panel.castShadow = panel.receiveShadow = true
  hinge.add(panel, lit)
  group.add(box, hinge, shadow(1.69, 1.17))
  const contents=tray(group)
  group.userData.animate = ({ time = 0, opened = 0, focused = false, manifest=null } = {}) => {
    contents(opened,manifest)
    hinge.rotation.x = lidAngle(opened)
    lit.visible = !opened && (focused || Math.sin(time * 4 + group.position.x) > -0.75)
  }
  return group
}
