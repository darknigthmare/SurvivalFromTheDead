import * as T from 'three'

// Six faces par cordage, un seul lot pour les deux élévateurs, leurs
// manchons et les quatre nappes. Les tampons restent les mêmes en vol.
const faces = 6
const axle = Array.from({ length: faces }, (_, i) => {
  const a = (i * 2 * Math.PI) / faces
  return [Math.cos(a), Math.sin(a)]
})
const strap = new T.Color(0x39362a)
const metal = new T.Color(0xc9cbc5)
const front = new T.Color(0xe4ddbc)
const rear = new T.Color(0x51534b)
const brake = new T.Color(0xee8524)

function cableBatch(parent) {
  const geometry = new T.BufferGeometry()
  const capacity = 64
  const indices = []
  for (let i = 0; i < capacity; i++)
    for (let j = 0; j < faces; j++) {
      const a = i * 2 * faces + j,
        b = i * 2 * faces + ((j + 1) % faces)
      indices.push(a, b, a + faces, b, b + faces, a + faces)
    }
  geometry.setIndex(indices)
  function field(name) {
    const attr = new T.BufferAttribute(new Float32Array(2 * faces * capacity * 3), 3)
    geometry.setAttribute(name, attr.setUsage(T.DynamicDrawUsage))
    return attr
  }
  const pos = field('position'),
    normal = field('normal'),
    colour = field('color')
  const mesh = new T.Mesh(
    geometry,
    new T.MeshPhongMaterial({ vertexColors: true, specular: 0x292925, shininess: 14 }),
  )
  mesh.name = 'Élévateurs et suspentes'
  mesh.frustumCulled = false
  parent.add(mesh)
  const axis = new T.Vector3(),
    x = new T.Vector3(),
    z = new T.Vector3()
  const offset = new T.Vector3(),
    n = new T.Vector3()
  const eye = new T.Vector3()
  let cursor, pixel
  function begin(toLocal, vertical, resolution) {
    cursor = 0
    eye.setFromMatrixPosition(toLocal)
    pixel = (1.35 * vertical) / resolution
  }
  function cable(a, b, radius, tint, flat = 1) {
    axis.subVectors(b, a).normalize()
    x.set(axis.y, -axis.x, 0)
    if (x.lengthSq() < 1e-8) x.set(1, 0, 0)
    x.normalize()
    z.crossVectors(axis, x)
    // Plancher visuel en pixels du tampon 3D, y compris à demi-résolution.
    // Les deux extrémités ont chacune leur diamètre en perspective.
    for (const point of [a, b]) {
      const r = Math.max(radius, Math.min(0.046, point.distanceTo(eye) * pixel))
      for (const [u, v] of axle) {
        offset
          .copy(point)
          .addScaledVector(x, r * u)
          .addScaledVector(z, r * v * flat)
        n.copy(x)
          .multiplyScalar(u * flat)
          .addScaledVector(z, v)
          .normalize()
        pos.setXYZ(cursor, offset.x, offset.y, offset.z)
        normal.setXYZ(cursor, n.x, n.y, n.z)
        colour.setXYZ(cursor++, tint.r, tint.g, tint.b)
      }
    }
  }
  function end() {
    geometry.setDrawRange(0, cursor * 3)
    pos.needsUpdate = normal.needsUpdate = colour.needsUpdate = true
  }
  return { mesh, begin, cable, end }
}

export function rigging(root, body, wing, position) {
  const { mesh, begin, cable, end } = cableBatch(root)
  const lines = [-1, 1].map((side) => {
    const pin = (rib, row) => new T.Vector3(...position(5 + side * rib, 0, row, false))
    // Les attaches utilisent les nervures réelles de la voile, y compris
    // lorsque son incidence et son envergure changent à l'ouverture.
    return {
      side,
      wrist: body.getObjectByName('hand' + side),
      rows: [0.09, 0.77].map((v) => Array.from({ length: 6 }, (_, i) => pin(i, v))),
      tail: [pin(2, 1), pin(4, 1)],
    }
  })
  const inverse = new T.Matrix4(),
    eye = new T.Matrix4()
  const base = new T.Vector3(),
    guide = new T.Vector3(),
    point = new T.Vector3()
  const ring = new T.Vector3(),
    brakeFork = new T.Vector3(),
    step = new T.Vector3()
  const palm = new T.Vector3()
  return function update(camera, resolution, k, toggles, rise) {
    mesh.visible = k > 0.08 && wing.visible
    if (!mesh.visible) return
    root.updateWorldMatrix(true, false)
    wing.updateMatrix()
    inverse.copy(root.matrixWorld).invert()
    eye.multiplyMatrices(inverse, camera.matrixWorld)
    const v = Math.tan((camera.fov * Math.PI) / 360)
    const inflate = T.MathUtils.smoothstep(k, 0.08, 0.48)
    begin(eye, v, resolution)
    for (const [i, { side, wrist, rows, tail }] of lines.entries()) {
      // En première personne, les sangles suivent le même espace que les
      // gants. En vue extérieure elles partent du harnais sur les épaules.
      if (toggles) {
        const wide = v * camera.aspect
        base.set(side * 0.97 * wide * 0.21, -1.2 * v * 0.21, -0.21).applyMatrix4(eye)
        guide
          .set(side * 0.75 * wide * 0.38, (rise - (1 - inflate) * 0.62) * v * 0.38, -0.38)
          .applyMatrix4(eye)
      } else {
        base.set(side * 0.19, 0.465, -0.138).applyMatrix4(body.parent.matrix)
        guide.set(side * 0.305, 0.5 + 0.61 * inflate, -0.13)
      }
      cable(base, guide, 0.019, strap, 0.34)
      step.lerpVectors(base, guide, 0.78)
      ring.lerpVectors(base, guide, 0.88)
      cable(step, ring, 0.022, brake, 0.45)
      step.lerpVectors(base, guide, 0.96)
      cable(step, guide, 0.023, metal, 0.51)
      for (const [row, pins] of rows.entries()) {
        const along = row ? 1 : -1
        if (toggles) {
          ring
            .set(
              side * (0.735 + 0.048 * along) * camera.aspect * v * 0.385,
              (rise + 0.12 - (1 - inflate) * 0.62) * v * 0.385,
              -0.385,
            )
            .applyMatrix4(eye)
        } else {
          ring.copy(guide)
          ring.z += 0.062 * along
          ring.y += 0.085 * inflate
        }
        cable(guide, ring, 0.011, strap, 0.45)
        for (const pin of pins)
          cable(ring, point.copy(pin).applyMatrix4(wing.matrix), 0.0038, row ? rear : front)
      }
      if (toggles) {
        const toggle = toggles[i]
        toggle.updateWorldMatrix(true, false)
        for (const sign of [-1, 1]) {
          palm
            .set(sign * 0.021, -0.046, -0.141)
            .applyMatrix4(toggle.matrixWorld)
            .applyMatrix4(inverse)
          cable(palm, guide, 0.0034, brake)
        }
      } else {
        wrist.updateWorldMatrix(true, false)
        palm.setFromMatrixPosition(wrist.matrixWorld).applyMatrix4(inverse)
        cable(palm, guide, 0.005, brake)
      }
      brakeFork.lerpVectors(tail[0], tail[1], 0.5).applyMatrix4(wing.matrix).lerp(guide, 0.35)
      cable(guide, brakeFork, 0.004, brake)
      for (const pin of tail) cable(brakeFork, point.copy(pin).applyMatrix4(wing.matrix), 0.0035, front)
    }
    end()
  }
}
