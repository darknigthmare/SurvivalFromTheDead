// Low characters extend well outside an upright hit cylinder. Sample the
// skull, chest, pelvis and remaining thigh on their own camera-depth planes.
const floor = [
  [0.65, 0.36, 0.19, 0.207],
  [0.34, 0.26, 0.195, 0.275],
  [0.035, 0.195, 0.17, 0.248],
  [-0.263, 0.188, 0.161, 0.218],
  [-0.566, 0.169, 0.145, 0.198],
]
const prone = [
  [-0.225, 0.435, 0.169, 0.184],
  [0.054, 0.302, 0.179, 0.257],
  [0.387, 0.168, 0.162, 0.22],
  [0.699, 0.141, 0.129, 0.19],
]
export function lowContact(a, p, eye, sx, cz, slope) {
  const down = a.rest === 'floor'
  const turn = Math.sin(a.yaw),
    forward = Math.cos(a.yaw)
  const scale = a.kind === 'brute' ? 1.17 : 1
  let nearest = Infinity,
    head = false
  const samples = down ? floor : prone
  for (let i = 0; i < samples.length; i++) {
    const [offset, height, half, width] = samples[i]
    const x = p.x - a.x - turn * offset * scale,
      z = p.z - a.z - forward * offset * scale
    // With a steep downward ray, the horizontal projection alone misses
    // the near side of a recumbent body. Use the closest point in 3D.
    const projected = x * sx + z * cz
    const t = (projected + slope * (a.y + height * scale - eye)) / (1 + slope * slope)
    if (Math.abs(projected - t) > width * scale) continue
    if (t <= 0 || t >= nearest || Math.abs(x * cz - z * sx) > width * scale) continue
    if (Math.abs(eye + t * slope - a.y - height * scale) > half * scale) continue
    nearest = t
    head = i === 0
  }
  if (nearest !== Infinity) return { depth: nearest, head }
}
