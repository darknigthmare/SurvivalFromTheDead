import { hercules } from './hercules-art.mjs'
import { aircraftMotion, releaseTime } from './exit-path.mjs'
import * as T from 'three'
import { lofts, paint } from './cabin-finish.mjs'
import { batch } from './world-batch.mjs'
import { randomSource } from './world-art.mjs'
import { INTRO } from './halo.mjs'

const tau = 2 * Math.PI
const graphite = 0x1d292f
const orange = 0xf06423

// Peinture continue sur les couples, plaques et rivets dans le même atlas.
function skin(cargo, aid) {
  const rand = randomSource(962)
  return paint(2048, 1024, (ctx, w, h) => {
    ctx.fillStyle = cargo ? '#858f91' : '#ebe6dc'
    ctx.fillRect(0, 0, w, h)
    for (let j = 0; j < 20; j++)
      for (let i = 0; i < 34; i++) {
        const x = (i * w) / 34,
          y = (j * h) / 20
        ctx.fillStyle = 'rgba(16,31,42,' + rand() * 0.082 + ')'
        ctx.fillRect(x, y, w / 34, h / 20)
        ctx.strokeStyle = '#20272d77'
        ctx.lineWidth = 0.85
        ctx.strokeRect(x, y, w / 34, h / 20)
        ctx.fillStyle = '#fffeee70'
        for (let k = 2; k < 51; k += 4) ctx.fillRect(x + 2, y + k, 1.3, 1.3)
      }
    for (let i = 0; i < 18000; i++) {
      ctx.fillStyle = rand() < 0.52 ? '#1a283418' : '#fff4d91c'
      ctx.fillRect(rand() * w, rand() * h, rand() * 9, rand() * 1.7)
    }
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(w / 2, h / 2 - (side * h) / 4)
      ctx.scale(side, 1)
      ctx.fillStyle = cargo ? '#293639' : aid ? '#b64125' : '#176178'
      ctx.fillRect(-1024, -11, 2048, 42)
      ctx.fillStyle = '#f57928'
      ctx.fillRect(-1024, 36, 2048, 6)
      ctx.fillStyle = cargo ? '#e4e6d9' : '#283a43'
      ctx.font = 'bold 34px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(
        cargo ? 'A C - 1 3 0 J     /    07' : aid ? 'S E C O U R S    +    13' : 'M A S S I L I A',
        cargo ? -212 : -330,
        -22,
      )
      ctx.font = 'bold 23px monospace'
      ctx.fillText('F–LQ13', 534, -20)
      if (!cargo)
        for (let k = -8; k <= 8; k++) {
          ctx.fillStyle = '#b9cac8'
          ctx.beginPath()
          ctx.roundRect(k * 66 - 11, -9, 22, 32, 8)
          ctx.fill()
          ctx.fillStyle = '#142833'
          ctx.beginPath()
          ctx.roundRect(k * 66 - 9, -7, 18, 28, 7)
          ctx.fill()
        }
      ctx.restore()
    }
  })
}

// Lignes d'assemblage, trappes, traces de circulation et de suie. Le bord
// d'attaque occupe les deux bords verticaux de la texture déroulée.
function wingSkin() {
  const rand = randomSource(480)
  const map = paint(1536, 768, (c, w, h) => {
    c.fillStyle = '#ced2d2'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 34; i++)
      for (let j = 0; j < 20; j++) {
        const x = (w * i) / 34,
          y = (j * h) / 20
        c.fillStyle = 'rgba(12,21,28,' + 0.126 * rand() + ')'
        c.fillRect(x, y, w / 34, h / 20)
        c.strokeStyle = '#323b404d'
        c.lineWidth = 0.85
        c.strokeRect(x, y, w / 34, h / 20)
        c.fillStyle = '#20272d77'
        for (let k = 3; k < 38; k += 5) c.fillRect(x + 3, y + k, 1.04, 1.01)
      }
    for (let j = 0; j < 2; j++) {
      c.save()
      c.translate(0, h * j)
      c.scale(1, 1 - 2 * j)
      c.fillStyle = '#3b4347'
      c.fillRect(0, 0, w, 48)
      c.fillStyle = '#191d1f'
      c.fillRect(0, 48, w, 4)
      c.fillRect(0, 58, w, 2)
      c.strokeStyle = '#283638b9'
      c.lineWidth = 2.2
      c.strokeRect(100, 111, 1135, 124)
      c.setLineDash([17, 6])
      c.strokeRect(105, 117, 1124, 112)
      c.setLineDash([])
      for (let k = 1; k < 11; k++) {
        const x = 136 * k
        c.strokeRect(x, 192, 42, 18)
        c.fillStyle = '#404f5359'
        c.fillRect(x + 3, 195, 36, 12)
        c.fillStyle = '#373c3f'
        c.font = 'bold 11px monospace'
        c.fillText('NO STEP', x, 254)
      }
      for (const x of [400, 795]) {
        for (let i = 0; i < 2200; i++) {
          c.fillStyle = '#060b1014'
          c.fillRect(x + (rand() + rand() - 1) * 67, 65 + rand() * 224, 1.7 * rand(), rand() * 57)
        }
      }
      c.fillStyle = '#38404a'
      c.font = 'bold 106px monospace'
      c.fillText('07', 1290, 231)
      c.restore()
    }
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = i % 4 ? '#0c182212' : '#fff6d92c'
      c.fillRect(rand() * w, rand() * h, rand() * 2.2, rand() * 22)
    }
  })
  map.anisotropy = 4
  return map
}
function airframe(parent, textures, kind) {
  if (kind === 'cargo') return hercules(parent, textures, skin(true, false), wingSkin())
  const r = 2.56
  const root = new T.Group(),
    shell = new T.Group()
  root.rotation.y = Math.PI
  root.add(shell)
  parent.add(root)
  const skinHull = lofts(shell, skin(false, kind === 'aid'), 0x46484a)
  const nose = 18
  const rings = [
    [-19, 0.025, 3.54],
    [-17, 0.19, 3.25],
    [-14, 0.44, 2.52],
    [-11, 0.8, 1.78],
    [-8, 1, 1.18],
    [8, 1, 1.18],
    [nose - 5, 0.96, 1.08],
    [nose - 3, 0.79, 0.78],
    [nose - 1.6, 0.55, 0.49],
    [nose - 0.61, 0.36, 0.33],
    [nose - 0.19, 0.18, 0.3],
    [nose, 0.01, 0.3],
  ]
  for (let i = 1; i < rings.length; i++) {
    const [z0, r0, h0] = rings[i - 1],
      [z1, r1, h1] = rings[i]
    skinHull.surface(
      56,
      3,
      (u, v) => {
        const a = tau * u
        const radius = (r0 + v * (r1 - r0)) * r
        return [Math.sin(a) * radius, h0 + v * (h1 - h0) - Math.cos(a) * radius, (1 - v) * z0 + v * z1, 1]
      },
      0xffffff,
      (u, v) => [(19 + z0 + (z1 - z0) * v) / (19 + nose), u],
    )
  }
  skinHull.flush()
  const fus = batch(shell, textures),
    b = batch(root, textures)
  const strakes = lofts(root, textures.steel, 0x535659)
  const empennage = lofts(shell, textures.steel, 0x404040)
  const fans = [],
    beacons = []
  for (const s of [-1, 1]) {
    // Cockpit vitré, montants, trappes du train, dérive et gouverne de direction.
    for (let i = 0; i < 4; i++) {
      // Le pare-brise suit les couples du nez, avec des montants en retrait.
      empennage.surface(
        5,
        5,
        (u, v) => {
          const a = 0.008 + 0.305 * i + 0.279 * u,
            k = v * 0.78 + 0.12
          const rad = (0.79 + k * 0.17) * r + 0.046
          return [s * Math.sin(a) * rad, 0.78 + 0.3 * k + Math.cos(a) * rad, nose - 3 - k * 2]
        },
        0x162935,
      )
    }
    fus.box(s * r * 0.82, -0.8, 1, 0.75, 0.98, 9.43, 0x4b595c, 0, 0.03, 0.15 * s, 'steel')
    const fin = (u, v) => [s * (0.33 - 0.228 * v), 3.12 + v * 6.92, -9 - 6.64 * v - u * (7.58 - 4.9 * v)]
    empennage.surface(11, 10, fin, kind === 'civil' ? 0x207889 : 0x46525b)
    empennage.surface(
      6,
      1,
      (u, v) => {
        const a = fin(u, 0.86 + v * 0.085)
        a[0] += s * 0.02
        return a
      },
      orange,
    )
    empennage.surface(2, 1, (u, v) => fin(0, v).map((a, i) => (i ? a : a * (1 - 2 * u))), 0x536569)
    for (const tail of [false, true]) {
      const span = tail ? 8 : 17.2
      const at = (u, v) => {
        const a = tau * v
        const width = (tail ? 1.98 : 3.74) * (1 - u * 0.77)
        const x = 1 + u * span,
          y = (tail ? 2.9 : -0.615) + u * 0.92
        const z = (tail ? -14 : 1.55) - u * (tail ? 3 : 6.11)
        return [s * x, y + Math.sin(a) * width * 0.123, z + Math.cos(a) * width]
      }
      const foil = tail ? empennage : strakes
      foil.surface(22, 18, at, tail ? 0x859097 : 0xe9eeec, 6)
      for (const side of [0.19, 0.33, 0.41])
        foil.surface(
          20,
          1,
          (u, v) => {
            const a = at(u, side + v * 0.004)
            a[1] += 0.019
            return a
          },
          graphite,
        )
      for (let i = 1; i <= 6; i++) {
        const p = at(i / 7, 0.36)
        const base = tail ? fus : b
        base.box(...p, 0.095, 0.13, tail ? 0.76 : 1.85, 0x485455, 0, 0, 0, 'steel')
      }
      if (!tail) {
        const [x, y, z] = at(1, 0.25)
        b.box(x + s * 0.128, y + 0.52, z - 0.21, 0.126, 1.23, 1.54, orange, 0, 0.33, -s * 0.19)
        const nav = new T.Mesh(
          new T.SphereGeometry(0.154, 10, 6),
          new T.MeshBasicMaterial({ color: s === 1 ? 0xff4728 : 0x35ffee }),
        )
        nav.position.set(x, y + 0.13, z + 0.54)
        root.add(nav)
        beacons.push(nav)
      }
    }
    for (const x of [6.39]) {
      const y = -2.3,
        z = 4.36 - x * 0.279
      b.box(s * x, y + 1.29, z - 0.18, 0.28, 1.7, 2.68, 0x63727a, 0, -0.47)
      const duct = lofts(root, textures.steel, 0x666666)
      const stages = [
        [-2.23, 0.54],
        [-1.42, 0.73],
        [-1.24, 1.02],
        [1.41, 1.16],
        [1.62, 1.1],
        [1.64, 0.976],
        [1.45, 0.935],
        [1.06, 0.908],
      ]
      for (let i = 1; i < stages.length; i++) {
        const [a, k] = stages[i - 1],
          [c, m] = stages[i]
        duct.surface(
          28,
          1,
          (u, v) => [
            x * s + Math.cos(u * tau) * (k + (m - k) * v),
            y + Math.sin(u * tau) * (k + (m - k) * v),
            z + a + (c - a) * v,
          ],
          i < 3 ? graphite : i === 3 ? 0x858e91 : i < 6 ? 0xf0f6ff : graphite,
        )
      }
      duct.flush()
      const fan = new T.Group()
      fan.position.set(s * x, y, z + 1.07)
      root.add(fan)
      fans.push(fan)
      const f = batch(fan, textures)
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * tau
        f.box(0.531 * Math.cos(a), 0.531 * Math.sin(a), 0, 0.746, 0.055, 0.16, 0x303b3e, 0, 0.45, a + 0.155)
      }
      f.flush()
      const hub = new T.Mesh(
        new T.ConeGeometry(0.274, 0.41, 20),
        new T.MeshStandardMaterial({ color: graphite }),
      )
      hub.position.set(s * x, y, z + 1.28)
      hub.rotation.x = Math.PI / 2
      root.add(hub)
    }
  }
  empennage.flush()
  strakes.flush()
  b.flush()
  fus.flush()
  return {
    root,
    update(t, external) {
      shell.visible = external
      for (const rotor of fans) rotor.rotation.z = t * 46
      for (const light of beacons) light.scale.setScalar(t % 1.12 < 0.08 ? 1.37 : 0.56)
    },
  }
}

export function aircraft(scene, textures) {
  const group = new T.Group(),
    planes = new Map()
  scene.add(group)
  return {
    group,
    update(g) {
      const drop = g?.phase === 'drop',
        inPlane = g?.phase === 'plane'
      group.visible = inPlane || (drop && g.phaseTime < 9)
      if (!group.visible) return
      const kind = g.flight?.kind ?? (drop ? g.insert?.kind : null) ?? 'cargo'
      if (!planes.has(kind)) planes.set(kind, airframe(group, textures, kind))
      for (const [k, item] of planes) item.root.visible = k === kind
      planes
        .get(kind)
        .update(
          g.time + (g.intro ? INTRO - g.intro : INTRO),
          (drop && (!g.insert?.exit || releaseTime(g) > 0.54)) || g.intro > 2.42,
        )
      if (drop && g.insert) {
        const { x, z, y, dir } = g.insert
        if (g.insert.exit) group.position.copy(aircraftMotion(g))
        else group.position.set(x, y + 3, z + dir * (10 + g.phaseTime * 33))
      } else group.position.set(0, 0, 0)
    },
  }
}
export function cameraFlight(g, camera) {
  const t = INTRO - g.intro,
    sign = g.flight ? -1 : 1
  if (g.intro > 2.42) {
    const theta = g.flight ? 0.8 + t * 0.51 : 0.754 + t * 0.453
    camera.position.set(
      Math.sin(theta) * (37 - 2.6 * t),
      g.flight ? 22 + t * 3.9 : 10.1 + 3.1 * t,
      sign * Math.cos(theta) * (37 - 2.6 * t),
    )
    camera.lookAt(0, g.flight ? 1.6 : 1.3, sign * (0.09 - t * 0.31))
    camera.rotateZ(-0.072 + t * 0.029)
    camera.fov = g.flight ? 46 : 42 + Math.min(7, t * 4.4)
  } else {
    // Deuxième plan dans le même volume que le joueur, raccord sur le regard.
    const u = g.intro / 2.42,
      s = u * u * (3 - 2 * u),
      p = g.player
    camera.position.set(
      p.x * (1 - s) + (g.flight ? 0.21 : 0.39) * s,
      1.6 + 0.48 * s,
      p.z - (g.flight ? 5 : 6.5) * s,
    )
    camera.rotation.set(p.pitch - 0.12 * s, p.yaw + (g.flight ? -0.27 : 0.195) * s, 0.057 * s, 'YXZ')
    camera.fov = camera.fov * (1 - s) + 57 * s
  }
  camera.updateProjectionMatrix()
}

// Prolongement hors limites. La zone jouable reste la scène du niveau,
// sans géométrie superposée à ses rues ni à ses points de repère.
export function outskirts(group, textures) {
  const b = batch(group, textures),
    r = randomSource(311)
  for (let row = 0; row < 16; row++)
    for (let col = -13; col <= 13; col++) {
      const x = col * 36,
        z = row * 36 - 62
      if (Math.hypot(x, z) > 530) continue
      if (Math.abs(x) < 127 && z < 128) continue
      const zz = z === 118 ? 128 : z
      b.box(x, -1, zz, 36, 1.56, 36, 0x64615a, 0, 0, 0, 'rough')
      const buildings = r() > 0.18
      b.box(x, -0.21, zz, 31.9, 0.26, 31.9, buildings ? 0x948b81 : 0x49543a)
      if (buildings) {
        const tone = [0xc9b495, 0xc3b9ab, 0xe0cdaa, 0x93806b][Math.floor(r() * 4)]
        for (const side of [-1, 1]) {
          const h = 3 + Math.pow(r(), 2) * 20,
            w = 7 + 4 * r()
          b.box(x + side * 9, h / 2, zz, w, h, 22 + r() * 7, tone, 0, 0, 0, 'skyline')
          b.box(x + side * 9, h + 0.14, zz, w + 0.42, 0.29, 28, 0x935e48)
          b.box(x + side * 8, h + 0.72, zz + 5, 3.8, 1.4, 6, 0xc3b7a9)
        }
      } else
        for (let j = 0; j < 21; j++) {
          const px = x + r() * 26 - 13,
            pz = zz + r() * 26 - 13
          b.pipe(px, 1 + r() * 2, pz, 3.3 + r() * 2, 4 + r() * 2, j % 2 ? 0x414836 : 0x556043)
        }
    }
  b.box(0, -0.96, 116, 221, 1.9, 11, 0x867c6f)
  for (const sign of [-1, 1]) b.box(sign * 119, -0.99, 15, 17, 1.8, 190, 0x837e76)
  b.flush()
}
