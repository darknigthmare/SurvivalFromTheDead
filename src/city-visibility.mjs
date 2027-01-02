import { DynamicDrawUsage, Frustum, Matrix4, Sphere } from 'three'

// Distance au-delà de laquelle une arête adoucie passe sous le pixel.
export const softReach = (radius) => 15 + 7 * Math.min(radius, 3)

// `plain` est le même lot en volumes simples : chaque objet est dessiné une
// seule fois, arrondi près de la caméra et simple au loin.
// Conserver les couleurs et les matrices source, y compris après un demi-tour.
export function cityDetail(mesh, items, plain) {
  const transforms = mesh.instanceMatrix.array.slice(),
    colors = mesh.instanceColor.array.slice()
  const lots = plain ? [mesh, plain] : [mesh]
  for (const lot of lots) {
    lot.instanceMatrix.setUsage(DynamicDrawUsage)
    lot.instanceColor.setUsage(DynamicDrawUsage)
    lot.computeBoundingSphere()
  }
  if (plain) plain.count = 0
  const radius = items.map(([m]) => {
    const e = m.elements
    return 0.5 * Math.hypot(e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10])
  })
  const sphere = new Sphere()
  mesh.userData.selectDetails = (view, eye, economy) => {
    for (const lot of lots) lot.count = 0
    for (let i = 0; i < radius.length; i++) {
      const r = radius[i],
        a = i * 16,
        b = i * 3
      sphere.center.set(transforms[a + 12], transforms[a + 13], transforms[a + 14])
      const d = sphere.center.distanceTo(eye)
      if (r < 1.6 && d > (economy ? 32 + 43 * r : 68 + 53 * r)) continue
      sphere.radius = r + 4 + d * 0.17
      if (economy && d > 15 && !view.intersectsSphere(sphere)) continue
      const lot = plain && (!items[i][2] || d - r > softReach(r)) ? plain : mesh
      lot.instanceMatrix.array.set(transforms.subarray(a, a + 16), lot.count * 16)
      lot.instanceColor.array.set(colors.subarray(b, b + 3), lot.count * 3)
      lot.count++
    }
    for (const lot of lots)
      for (const a of [lot.instanceMatrix, lot.instanceColor]) {
        a.clearUpdateRanges()
        if (lot.count) a.addUpdateRange(0, lot.count * a.itemSize)
        a.needsUpdate = true
      }
  }
}
export function citySelector() {
  const planes = new Frustum(),
    matrix = new Matrix4()
  let last
  return (root, camera, economy) => {
    camera.updateMatrixWorld()
    if (
      last &&
      camera.position.distanceToSquared(last.eye) < 3 &&
      Math.abs(camera.quaternion.dot(last.angle)) > 0.998 &&
      camera.aspect === last.aspect &&
      Math.abs(camera.fov - last.fov) < 3
    )
      return
    last = {
      eye: camera.position.clone(),
      angle: camera.quaternion.clone(),
      aspect: camera.aspect,
      fov: camera.fov,
    }
    planes.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    // Un lieu caché garde ses volumes complets jusqu'à sa prochaine visite.
    root.traverseVisible((o) => o.userData.selectDetails?.(planes, camera.position, economy))
  }
}
