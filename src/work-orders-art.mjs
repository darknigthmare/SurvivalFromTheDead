import * as T from 'three'
import { batch } from './world-batch.mjs'
import { paint } from './world-art.mjs'
import { benches, stationsByTrade, trades } from './work-orders.mjs'
import { workshops } from './outer-port.mjs'
const dark = 0x202826,
  steel = 0x606f70,
  silver = 0xc6c0ad,
  brass = 0xb88b48,
  lead = 0x3c4748
const copper = 0xb86a40,
  red = 0xad3827
export function equipment(b, room) {
  const { mark, stage } = benches[room.id],
    job = trades[mark]
  const { x, z } = room.worktops[0]
  const rod = (a, d, r, color) => b.beam(...a, ...d, r, color, r, '', true)
  const horizontal = (X, Y, Z, w, length, c) => rod([X - length / 2, Y, Z], [X + length / 2, Y, Z], w, c)
  const button = (Z, Y, C, X = x + 0.239) => horizontal(X, Y, Z, 0.043, 0.039, C)
  if (stage === 'test') {
    // Meter, status readouts and the two probes feeding the tested part.
    b.box(x, 1.173, z - 0.49, 0.47, 0.39, 0.61, steel, 0, 0, 0, 'steel')
    b.box(x + 0.238, 1.214, z - 0.49, 0.014, 0.249, 0.54, dark)
    b.box(x + 0.251, 1.24, z - 0.55, 0.012, 0.162, 0.312, 0x43736c, 0, 0, 0, 'lit')
    for (let j = 0; j < 13; j++) {
      const y = 1.237 + 0.042 * Math.sin(j * 0.73)
      b.box(x + 0.259, y, z - 0.68 + j * 0.021, 0.003, 0.022, 0.021, 0xb7e6bd, 0, 0, 0, 'lit')
    }
    for (const h of [1.271, 1.175]) button(z - 0.295, h, silver, x + 0.265)
    for (const s of [-1, 1]) {
      const tint = s === 1 ? red : dark
      button(z - 0.48 + s * 0.056, 1.05, tint, x + 0.256)
      rod([x + 0.265, 1.05, z - 0.48 + s * 0.056], [x + 0.373, 0.996, z - 0.32 + s * 0.036], 0.016, tint)
      rod([x + 0.373, 0.996, z - 0.32 + s * 0.036], [x + 0.124, 0.993, z + 0.34 + s * 0.071], 0.016, tint)
      b.box(x + 0.11, 1.03, z + 0.34 + s * 0.071, 0.092, 0.032, 0.037, tint)
    }
  } else {
    // Bench press. The dies and travel stops sit over the repair area.
    b.box(x, 1.012, z + 0.51, 0.72, 0.084, 0.7, dark, 0, 0, 0, 'steel')
    b.box(x, 1.729, z + 0.51, 0.38, 0.16, 0.68, job.color, 0, 0, 0, 'steel')
    for (const s of [-1, 1]) {
      b.pipe(x, 1.377, z + 0.51 + s * 0.275, 0.071, 0.7, silver)
      b.pipe(x, 1.833, z + 0.51 + s * 0.275, 0.115, 0.067, lead)
    }
    b.pipe(x, 1.62, z + 0.51, 0.225, 0.411, job.color)
    b.pipe(x, 1.377, z + 0.51, 0.108, 0.174, silver)
    b.pipe(x, 1.245, z + 0.51, 0.186, 0.111, lead)
    b.box(x, 1.089, z + 0.51, 0.204, 0.097, 0.311, silver)
    rod([x + 0.14, 1.7, z + 0.278], [x + 0.27, 1.924, z - 0.047], 0.022, silver)
    rod([x + 0.27, 1.924, z - 0.047], [x + 0.301, 1.98, z - 0.166], 0.04, dark)
  }
  const Z = z + (stage === 'test' ? 0.38 : -0.46)
  if (mark === 'O') {
    b.box(x, 1.126, Z, 0.42, 0.305, 0.522, lead)
    for (const s of [-1, 1]) {
      b.box(x + 0.231, 1.124, Z + 0.115 * s, 0.065, 0.24, 0.209, dark)
      horizontal(x + 0.29, 1.115, Z + s * 0.115, 0.149, 0.113, copper)
      for (let i = 0; i < 4; i++) horizontal(x + 0.242 + i * 0.032, 1.115, Z + s * 0.115, 0.159, 0.009, brass)
      horizontal(x + 0.351, 1.115, Z + s * 0.115, 0.071, 0.046, steel)
      b.pipe(x, 1.35, Z + 0.115 * s, 0.045, 0.147, brass)
      b.pipe(x, 1.418, Z + 0.115 * s, 0.075, 0.047, s === 1 ? red : dark)
    }
  } else if (mark === 'E') {
    for (let i = -1; i <= 1; i++) {
      const t = Z + i * 0.198
      b.pipe(x, 1.02, t, 0.187, 0.085, lead)
      b.pipe(x, 1.09, t, 0.176, 0.093, silver)
      b.pipe(x, 1.144, t, 0.143, 0.029, dark)
      b.pipe(x, 1.173, t, 0.089, 0.03, brass)
      b.pipe(x, 1.207, t, 0.052, 0.043, steel)
    }
    horizontal(x, 1.061, Z, 0.087, 0.438, steel)
  } else {
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 16; i++) {
        const at = (i) => [
          x + 0.244 * Math.cos(i * 0.392699),
          1.01 + j * 0.061,
          Z + 0.27 * Math.sin(i * 0.392699),
        ]
        rod(at(i), at(i + 1), 0.061, dark)
      }
    for (const s of [-1, 1]) {
      horizontal(x + 0.141, 1.183, Z + s * 0.11, 0.101, 0.281, brass)
      horizontal(x + 0.267, 1.183, Z + s * 0.11, 0.128, 0.071, silver)
      horizontal(x + 0.321, 1.183, Z + s * 0.11, 0.064, 0.043, dark)
    }
  }
}

export function workSigns(parent) {
  const keys = ['O1', 'O2', 'E1', 'E2', 'S1', 'S2', 'O+', 'E+', 'S+']
  const map = paint(1024, 1152, (c) => {
    for (const [i, code] of keys.entries()) {
      const y = i * 128,
        j = trades[code[0]],
        tint = '#' + j.color.toString(16)
      c.fillStyle = '#192223'
      c.fillRect(0, y, 1024, 128)
      c.fillStyle = tint
      c.fillRect(8, y + 7, 157, 113)
      c.fillStyle = '#131b1c'
      c.font = 'bold 92px sans-serif'
      c.fillText(code, 18, y + 96, 137)
      c.font = 'bold 43px sans-serif'
      c.fillStyle = '#f0e2be'
      c.fillText(code[1] === '+' ? 'SECOURS ÉLECTRIQUE' : j.title.toUpperCase(), 193, y + 52, 792)
      c.font = 'bold 35px sans-serif'
      c.fillStyle = tint
      c.fillText(
        code[1] === '+'
          ? 'LIGNE DU DÉPÔT'
          : code[1] === '1'
            ? 'DIAGNOSTIC  /  ' + j.test.toUpperCase()
            : 'RÉPARATION  /  ' + j.repair.toUpperCase(),
        193,
        y + 105,
        792,
      )
    }
  })
  const b = batch(parent, { wayfinding: map })
  const label = (key, x, y, z, w, yaw) =>
    b.wall(
      x,
      y,
      z,
      w,
      w * 0.125,
      yaw,
      0xffffff,
      'wayfinding',
      0.994,
      1 / 9 - 0.004,
      0.003,
      (8 - keys.indexOf(key)) / 9 + 0.002,
    )
  const markers = []
  for (const room of workshops) {
    const t = benches[room.id],
      desk = room.worktops[0]
    for (const s of [-1, 1])
      label(t.code, room.x, 3.8, room.z + s * (room.d * 0.5 + 0.116), 5.83, s === 1 ? 0 : Math.PI)
    b.box(desk.x - 0.306, 2.794, desk.z, 0.079, 0.454, 3.247, lead)
    label(t.code, desk.x - 0.262, 2.794, desk.z, 3.18, Math.PI / 2)
    markers.push({ x: desk.x - 0.262, z: desk.z, y: 2.55, mark: t.mark, stage: t.stage, id: t.id })
  }
  for (const s of stationsByTrade) {
    const { x, z } = s.point
    // Flush service hatch on the pavement, clear of the main selector.
    b.box(x, 0.031, z, 1.34, 0.056, 1.64, steel)
    b.box(x, 0.067, z, 1.21, 0.04, 1.51, dark)
    for (let j = 0; j < 7; j++) b.box(x, 0.095, z - 0.502 + j * 0.153, 1.062, 0.018, 0.036, brass)
    const X = s.x,
      Z = s.z - 1.08
    b.box(X, 3.1, Z, 0.89, 0.117, 0.19, lead)
    for (const side of [-1, 1]) {
      b.box(X + side * 0.382, 2.288, Z, 0.104, 1.66, 0.161, steel)
      b.box(X + side * 0.382, 1.68, Z, 0.154, 0.21, 0.207, brass)
    }
    b.beam(X + 0.382, 3.1, Z, x, 2.865, z, 0.104, lead)
    b.beam(X - 0.382, 3.1, Z, x, 2.865, z, 0.104, lead)
    b.box(x, 2.784, z, 2.414, 0.346, 0.12, lead)
    for (const k of [-1, 1]) label(s.mark + '+', x, 2.78, z + k * 0.063, 2.39, k === 1 ? 0 : Math.PI)
    markers.push({ x, z, y: 2.526, mark: s.mark, stage: 'ready' })
  }
  b.flush()
  const lamps = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), markers.length)
  const m = new T.Matrix4(),
    color = new T.Color()
  markers.forEach((v, i) =>
    lamps.setMatrixAt(
      i,
      m.makeScale(v.id != null ? 0.071 : 1.55, 0.069, v.id != null ? 0.72 : 0.091).setPosition(v.x, v.y, v.z),
    ),
  )
  parent.add(lamps)
  return (g) => {
    for (const [i, v] of markers.entries()) {
      const state = g?.mission?.jobs?.[v.mark],
        step = state?.stage ?? 'test'
      const active = state?.doing && state.doing.id === v.id
      const repaired = v.stage === 'ready' && step === 'panel'
      lamps.setColorAt(
        i,
        color.setHex(active ? 0xffce65 : repaired ? 0x75b4e9 : step === v.stage ? 0x71ffc0 : 0x592d20),
      )
    }
    lamps.instanceColor.needsUpdate = true
  }
}
