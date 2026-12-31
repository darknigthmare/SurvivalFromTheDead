import { DynamicDrawUsage, Frustum, Matrix4, Sphere } from 'three'

// Conserver les couleurs et les matrices source, y compris après un demi-tour.
export function cityDetail(mesh, items) {
  const transforms = mesh.instanceMatrix.array.slice(),
    colors = mesh.instanceColor.array.slice()
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.instanceColor.setUsage(DynamicDrawUsage)
  mesh.computeBoundingSphere()
  const radius = items.map(([m]) => {
    const e = m.elements
    return 0.5 * Math.hypot(e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10])
  })
  const sphere = new Sphere()
  mesh.userData.selectDetails = (view, eye, economy) => {
    let count = 0
    for (let i = 0; i < radius.length; i++) {
      const r = radius[i],
        a = i * 16,
        b = i * 3
      sphere.center.set(transforms[a + 12], transforms[a + 13], transforms[a + 14])
      const d = sphere.center.distanceTo(eye)
      if (r < 1.6 && d > (economy ? 32 + 43 * r : 68 + 53 * r)) continue
      sphere.radius = r + 4 + d * 0.17
      if (economy && d > 15 && !view.intersectsSphere(sphere)) continue
      mesh.instanceMatrix.array.set(transforms.subarray(a, a + 16), count * 16)
      mesh.instanceColor.array.set(colors.subarray(b, b + 3), count * 3)
      count++
    }
    mesh.count = count
    for (const a of [mesh.instanceMatrix, mesh.instanceColor]) {
      a.clearUpdateRanges()
      if (count) a.addUpdateRange(0, count * a.itemSize)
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
    root.traverse((o) => o.userData.selectDetails?.(planes, camera.position, economy))
  }
}
