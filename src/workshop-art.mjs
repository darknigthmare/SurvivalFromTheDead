import * as T from 'three'
import { createWeapon } from './models-weapons.mjs'
import { surfaceMap } from './models-surface.mjs'

export function presentation() {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true })
  const canvas = gl.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Aperçu 3D. Utilisez les flèches pour tourner ou Début pour recentrer.')
  gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  gl.outputColorSpace = T.SRGBColorSpace
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 2, 0.03, 10)
  const key = new T.DirectionalLight(0xffead4, 4.7)
  const rim = new T.DirectionalLight(0xbde2ff, 7.6)
  key.position.set(1.6, 2.4, -1.7)
  rim.position.set(-1.85, 1.12, 1.31)
  scene.add(key, rim, new T.HemisphereLight(0xe5f0ff, 0xd1ae99, 2.1))
  let gun,
    size,
    request = 0,
    angle,
    height,
    zoom
  const render = () => {
    request = 0
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h || !gun) return
    if (
      canvas.width !== Math.round(w * gl.getPixelRatio()) ||
      canvas.height !== Math.round(h * gl.getPixelRatio())
    )
      gl.setSize(w, h, false)
    const radius = Math.max(size.y, size.z * (h / w), size.x)
    const ln = radius / (0.414 * zoom)
    camera.aspect = w / h
    camera.position
      .set(Math.sin(angle) * Math.cos(height), Math.sin(height), Math.cos(angle) * Math.cos(height))
      .multiplyScalar(ln)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    gl.render(scene, camera)
    if (!surfaceMap().image && document.contains(canvas)) request = requestAnimationFrame(render)
  }
  const schedule = () => {
    if (!request) request = requestAnimationFrame(render)
  }
  new ResizeObserver(schedule).observe(canvas)
  return {
    canvas,
    install(parent, spec) {
      if (gun?.userData.spec !== spec) {
        if (gun) {
          gun.removeFromParent()
          gun.userData.dispose()
        }
        gun = createWeapon(spec.id, spec, true)
        const box = new T.Box3().setFromObject(gun, true)
        gun.position.copy(box.getCenter(new T.Vector3())).negate()
        size = box.getSize(new T.Vector3())
        scene.add(gun)
      }
      parent.replaceChildren(canvas)
      return Math.round(size.z * 1000)
    },
    draw(a, b, k) {
      angle = a
      height = b
      zoom = k
      schedule()
    },
  }
}
