import * as T from 'three'
// Adhesive sling and old medical tape are attached to the original forearm.
// The shared passenger mesh and UV atlas stay untouched.
export function markMedic(actor) {
  const joint = actor.getObjectByName('elbow1')
  const wrist = actor.getObjectByName('hand1')
  if (!joint || !wrist) return
  const group = new T.Group()
  joint.add(group)
  group.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), wrist.position.clone().normalize())
  const band = new T.CylinderGeometry(0.051, 0.055, 0.029, 16, 1, true)
  const cloth = new T.MeshStandardMaterial({ color: 0xc2b295, roughness: 0.96, side: T.DoubleSide })
  const thread = new T.MeshStandardMaterial({ color: 0x9b4726, roughness: 1, side: T.DoubleSide })
  const wet = new T.MeshStandardMaterial({ color: 0x604a39, roughness: 0.85, side: T.DoubleSide })
  const geo = new T.BoxGeometry(0.012, 0.065, 0.005)
  const hand = []
  for (let i = 0; i < 5; i++) {
    const tape = new T.Mesh(band, i === 1 ? thread : cloth)
    tape.position.y = 0.075 + i * 0.021
    tape.rotation.z = (i % 2 ? 1 : -1) * 0.142
    tape.scale.x = tape.scale.z = 1.09 - i * 0.025
    group.add(tape)
  }
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI * i * 0.2
    const stain = new T.Mesh(geo, wet)
    stain.rotation.set(0.04, angle, 0.17 + 0.36 * Math.sin(i * 12))
    stain.position.set(0.056 * Math.sin(angle), 0.089 + 0.031 * Math.sin(i * 2.7), 0.056 * Math.cos(angle))
    group.add(stain)
    hand.push(stain)
  }
  const release = actor.userData.dispose
  actor.userData.dispose = () => {
    band.dispose()
    geo.dispose()
    cloth.dispose()
    thread.dispose()
    wet.dispose()
    release()
  }
  actor.userData.markMedic = (body) => {
    group.visible = body.hurt || body.scars > 0 || body.known
    cloth.color.set(body.hurt ? 0x9b7460 : body.known ? 0x94c4ad : 0xe6d7bf)
    thread.color.set(body.known ? 0x285e4d : 0xa86032)
    for (const [i, stain] of hand.entries()) stain.visible = i < Math.min(body.scars * 2, 8)
  }
}
