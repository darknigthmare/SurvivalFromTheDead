// Synthetic street-level units fitted to actual OSM edges. No inference
// about private addresses, existing businesses or buildings' real plans.
const types = ['medical', 'ammo', 'supply']
// Match an opposing wall or a perpendicular return in the *same* ring.
// Only carve when the room lies inside the footprint and a second open
// street is already reachable from the original district's road graph.
export function rearRoom(room, points, inspect, road) {
  const { x, z, tx, tz, depth, local } = room
  const loop = points.map(([a, b]) => [(a - x) * tx + (b - z) * tz, (a - x) * tz - (b - z) * tx])
  const half = 2.95
  for (const turn of [false, true]) {
    edge: for (let j = 0; j < loop.length; j++) {
      const [u0, d0] = loop[j],
        [u1, d1] = loop[(j + 1) % loop.length]
      const du = u1 - u0,
        dd = d1 - d0,
        len = Math.hypot(du, dd)
      if (turn ? dd < 5 || Math.abs(du / dd) > 0.043 : du > -6 || Math.abs(dd / du) > 0.021) continue
      const t = turn ? (depth + 2.55 - d0) / dd : -u0 / du
      if (t * len < 2.32 || (1 - t) * len < 2.32) continue
      const u = u0 + du * t,
        d = d0 + dd * t
      if (turn ? u < 4.4 || u > 7.5 : d < depth + 8 || d > 30) continue
      const end = turn ? depth + 4.66 : d,
        left = -half,
        right = turn ? u : half
      for (let v = depth + 0.44; v < end - 0.39; v += 0.4)
        for (let k = left + 0.4; k < right - 0.39; k += 0.4) {
          const p = local(k, v)
          if (!inspect(p.x, p.z)) continue edge
        }
      const out = local(turn ? u + 1.79 : u, turn ? d : d + 1.79)
      if (!road(out.x, out.z)) continue
      for (let h = 0.71; h <= 1.81; h += 0.5)
        for (let k = -0.65; k <= 0.65; k += 0.325) {
          const p = local(u + (turn ? h : k), d + (turn ? k : h))
          if (inspect(p.x, p.z)) continue edge
        }
      return rearPlan(room, { j, turn, u, d, end, left, right, offset: (t - 0.5) * len })
    }
  }
}

// Le plan de la réserve se déduit du passage retenu : une archive peut ne
// garder que celui-ci.
export function rearPlan(room, { j, turn, u, d, end, left, right, offset }) {
  const { depth, local, kind, side } = room
  const fixtures = []
  if (turn) {
    fixtures.push([-2.41, depth + 2.41, 0.71, 3.54, 1.22], [u * 0.64, end - 0.43, u * 0.49, 0.67, 1.93])
  } else {
    const bays = Math.floor((end - depth - 1.6) / 4.2)
    for (let i = 0; i < bays; i++) {
      const s = i % 2 ? -side : side
      const a = depth + 2.64 + ((end - depth - 3.8) * i) / bays
      if (kind === 'medical') {
        fixtures.push([s * 2.03, a, 1.29, 2.18, 0.79])
        if (i % 2 === 0) fixtures.push([s * 1.95, a + 1.25, 1.82, 0.18, 2.09])
      } else {
        fixtures.push([s * 1.97, a, 1.71, 0.91, 2.3])
        fixtures.push([-s * 2.55, a, 0.45, 2.74, 1.32])
      }
    }
  }
  const lamps = turn ? 2 : Math.ceil((end - depth) / 4.3)
  const lights = Array.from({ length: lamps }, (_, k) => ({
    u: turn ? (u - 1.52) * k : 0,
    d: turn ? d : depth + ((k + 0.5) * (end - depth)) / lamps,
    color: kind === 'medical' ? 0xc3ebff : kind === 'ammo' ? 0xffbf79 : 0xffe6b9,
  }))
  return {
    j,
    turn,
    u,
    d,
    end,
    left,
    right,
    fixtures,
    lights,
    out: local(turn ? u + 1.79 : u, turn ? d : d + 1.79),
    offset,
    cache: local(turn ? u - 1.59 : 0, turn ? d : end - 1.96),
  }
}

export function fitShops(city, mask, cell, r, road) {
  const shops = []
  const inspect = (x, z) => (Math.max(Math.abs(x), Math.abs(z)) < r - 1 ? mask[cell(x, z)] : 0)
  const blocks = city.houses.map(([levels, pts], i) => ({ i, pts: pts.slice(0, -1), levels }))
  blocks.sort((a, b) => Math.hypot(...a.pts[0]) - Math.hypot(...b.pts[0]))
  for (const { i, pts, levels } of blocks) {
    if (shops.length >= 12) break
    if (levels === 1) continue
    if (
      pts.reduce(
        (sum, [x, z], k) => sum + x * pts[(k + 1) % pts.length][1] - z * pts[(k + 1) % pts.length][0],
        0,
      ) > 0
    )
      pts.reverse()
    outer: for (let j = 0; j < pts.length; j++) {
      const [x0, z0] = pts[j],
        [x1, z1] = pts[(j + 1) % pts.length]
      const len = Math.hypot(x1 - x0, z1 - z0)
      if (len < 9 || len > 37) continue
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        tx = (x1 - x0) / len,
        tz = (z1 - z0) / len
      if (Math.max(Math.abs(x), Math.abs(z)) > r - 16 || shops.some((a) => Math.hypot(a.x - x, a.z - z) < 44))
        continue
      const local = (u, d) => ({ x: x + u * tx + d * tz, z: z + u * tz - d * tx })
      const entrance = local(0, -2.5)
      if (!road(entrance.x, entrance.z)) continue
      const ordinal = shops.length
      const width = 7 + 0.25 * (i % 4),
        depth = 6 + 0.5 * (i % 5),
        side = i % 2 ? 1 : -1
      // Reject courtyards, narrow kerbs and shallow wings.
      for (let d = -4; d <= depth + 0.6; d += 0.5)
        for (let u = -4; u <= 4; u += 0.5) {
          const p = local(u, d)
          if ((d >= 0.5 && !inspect(p.x, p.z)) || (d <= -0.5 && Math.abs(u) < 2 && inspect(p.x, p.z)))
            continue outer
        }
      const fixtures = [
        [side * (width / 2 - 0.4), depth / 2, 0.67, depth - 1.6, 2.1],
        [-side * 1.98, 2.65, 1.08, 2.6, 0.96],
        [-side * 2.35, depth - 1, 2.1, 0.8, 1.45],
      ]
      const room = {
        i,
        j,
        x,
        z,
        tx,
        tz,
        local,
        width,
        depth,
        side,
        fixtures,
        kind: types[ordinal % 3],
        cache: local(0, depth - 1.34),
      }
      const rear = rearRoom(room, pts, inspect, road)
      if (rear) room.rear = rear
      shops.push(room)
      // Keep the original roof height for vertical collision above the shop.
      const span = rear ? Math.ceil(rear.end + rear.right + 1) : 12
      for (let X = Math.floor(x) - span; X <= Math.ceil(x) + span; X += 0.5)
        for (let Z = Math.floor(z) - span; Z <= Math.ceil(z) + span; Z += 0.5) {
          const u = (X - x) * tx + (Z - z) * tz,
            d = (X - x) * tz - (Z - z) * tx
          const store =
            d >= -0.45 &&
            d <= depth - 0.12 &&
            Math.abs(u) <= width / 2 - 0.12 &&
            (d >= 0.4 || Math.abs(u) <= 1.35)
          if (!store) {
            if (!rear) continue
            const partition = d >= depth - 0.45 && d <= depth + 0.45 && Math.abs(u) <= 1.49
            const back =
              d >= depth + 0.14 && d <= rear.end - 0.14 && u >= rear.left + 0.14 && u <= rear.right - 0.14
            const exit = rear.turn
              ? Math.abs(u - rear.u) <= 0.81 && Math.abs(d - rear.d) <= 1.49
              : Math.abs(d - rear.d) <= 0.81 && Math.abs(u) <= 1.49
            if (!partition && !back && !exit) continue
          }
          const k = cell(X, Z)
          if (!mask[k]) continue
          const fix = (store ? fixtures : rear.fixtures).find(
            ([a, b, w, h]) => Math.abs(u - a) < w / 2 + 0.13 && Math.abs(d - b) < h / 2 + 0.13,
          )
          room.ceilings ??= new Map()
          room.ceilings.set(k, mask[k])
          mask[k] = fix ? Math.ceil(fix[4]) : 0
        }
      break
    }
  }
  return shops
}
export function shopAt(g, p = g.player) {
  return g.baseSpace?.shops?.find((a) => {
    const u = (p.x - a.x) * a.tx + (p.z - a.z) * a.tz,
      d = (p.x - a.x) * a.tz - (p.z - a.z) * a.tx
    if (a.rear && d >= a.depth && d < a.rear.end && u > a.rear.left && u < a.rear.right) return true
    return d > 0 && d < a.depth && Math.abs(u) < a.width / 2
  })
}
