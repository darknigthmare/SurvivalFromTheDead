import * as T from 'three'
import { createBlade } from './models-blades.mjs'
import { createThrowable } from './models-throwables.mjs'
import { createWeapon } from './models-weapons.mjs'
import { surfaceMap } from './models-surface.mjs'

// Studio de prise de vue, chargé seulement par scripts/render-contact.mjs.
export function contactStudio(width, height) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  gl.setSize(width, height)
  gl.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(18, width / height, 0.02, 20)
  const key = new T.DirectionalLight(0xffead4, 3.6),
    rim = new T.DirectionalLight(0xbde2ff, 3)
  key.position.set(-1.2, 2.2, 1.9)
  rim.position.set(1.6, 0.6, -1.4)
  scene.add(key, rim, new T.HemisphereLight(0xe5f0ff, 0xb9a79a, 1.9))
  return {
    async photo(kind, id) {
      for (let i = 0; i < 200 && !surfaceMap().image?.width; i++) await new Promise((r) => setTimeout(r, 30))
      const pivot = new T.Group()
      // Le coup de crosse se porte avec le fusil de série.
      const gun = id === 'crosse' ? createWeapon('rifle', undefined, true) : null
      const mesh = gun ?? (kind === 'blade' ? createBlade(id, true) : createThrowable(id, true))
      const turn = new T.Group()
      turn.add(mesh)
      if (gun) turn.rotation.set(0, Math.PI / 2, 0)
      // Lame couchée vers la droite, tranchant vers le bas ; engin debout.
      else if (kind === 'blade') turn.rotation.set(0.28, Math.PI / 2 + 0.2, -Math.PI / 2, 'ZYX')
      else turn.rotation.set(0.3, 0.62, -0.1)
      pivot.add(turn)
      scene.add(pivot)
      const box = new T.Box3().setFromObject(pivot, true),
        size = box.getSize(new T.Vector3())
      pivot.position.copy(box.getCenter(new T.Vector3())).negate()
      const half = Math.max(size.y / 2, size.x / 2 / camera.aspect)
      camera.position.set(0, 0, (half * 1.12) / Math.tan((camera.fov * Math.PI) / 360) + size.z / 2)
      camera.lookAt(0, 0, 0)
      camera.updateProjectionMatrix()
      gl.render(scene, camera)
      scene.remove(pivot)
      gun?.userData.dispose()
      return gl.domElement.toDataURL('image/webp', 0.9)
    },
  }
}
