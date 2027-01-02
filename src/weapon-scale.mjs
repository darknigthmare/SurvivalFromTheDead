// Millimetres, end to end on unmodified models. Locked to the actual mesh
// bounds by weapon-scale.test so the catalogue doesn't need to build 24 guns.
export const factoryLength = Object.freeze({
  rifle: 959,
  smg: 822,
  shotgun: 1023,
  tamaris: 916,
  molene: 1025,
  nacre: 735,
  tramont: 858,
  casside: 927,
  ganivelle: 1088,
  silex: 200,
  fario: 171,
  maures: 275,
  cairn: 1031,
  cormoran: 949,
  figueras: 1142,
  belvedere: 1259,
  narval: 1343,
  alcyon: 1152,
  vigie: 1040,
  emeraude: 982,
  balaruc: 1141,
  caire: 916,
  goeland: 820,
  arsin: 1057,
  gardian: 281,
  corail: 181,
  ventoux: 371,
  camargue: 977,
  alpilles: 1027,
  sansouire: 847,
  bartavelle: 1046,
  garrigue: 466,
  sanglier: 1087,
  sirocco: 920,
  martinet: 404,
  libeccio: 950,
})

export const lengthLabel = (mm) => (mm / 1000).toFixed(3).replace('.', ',') + ' m'

// The compact family used to inherit the long gun accessory dimensions.
// Map its components around the centre of the grip. A single transverse
// factor keeps round parts round; hands stay full size. Apply before building
// vertex normals and before merging the glove into the FPS draw call.
const pistols = {
  silex: [0.58, 0.675],
  fario: [0.54, 0.68],
  maures: [0.64, 0.724],
  gardian: [0.64, 0.72],
  corail: [0.58, 0.66],
  ventoux: [0.68, 0.78],
  cloueur: [0.84, 0.86],
}

export function fitHandgun(gun, parts) {
  const [radius, length] = pistols[gun.userData.spec.id]
  const y = (v) => (v + 0.067) * radius - 0.067
  const z = (v) => (v - 0.105) * length + 0.105
  for (const { positions: p } of parts) {
    for (let i = 0; i < p.length; i += 3) {
      p[i] *= radius
      p[i + 1] = y(p[i + 1])
      p[i + 2] = z(p[i + 2])
    }
  }
  // Reticles and transmissive lenses have their own material and transform.
  for (const part of gun.children) {
    const p = part.position
    p.set(p.x * radius, y(p.y), z(p.z))
    part.scale.set(part.scale.x * radius, part.scale.y * radius, part.scale.z * length)
  }
  const socket = gun.userData.laserSocket
  if (socket) {
    socket[0] *= radius
    socket[1] = y(socket[1])
    socket[2] = z(socket[2])
  }
  return { y, z }
}
