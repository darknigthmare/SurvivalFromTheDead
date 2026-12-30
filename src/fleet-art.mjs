import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { shadow } from './models-geometry.mjs'
import { clear, clamp, distance } from './sim-space.mjs'

const source = new URL('./art/fleet.glb', import.meta.url).href
let cache, loading
export async function prepareFleet() {
  loading ??= new GLTFLoader().loadAsync(source)
  try {
    cache = (await loading).scene
  } catch (error) {
    loading = null
    throw error
  }
}
function instantiate(v, economy) {
  const root = new T.Group()
  const shell = cache.getObjectByName(v.kind).clone()
  const body = (shell.material = shell.material.clone())
  body.side = T.FrontSide
  body.envMapIntensity = 1.6
  // Salissures de bas de caisse en coordonnées locales.
  if (!economy)
    body.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 panelPos;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n panelPos=position;')
      shader.fragmentShader =
        'varying vec3 panelPos;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      vec3 cell=floor(panelPos*vec3(240.,160.,190.));
      float seed=fract(sin(dot(mod(cell,71.),vec3(4.241,13.07,5.51)))*2241.274);
      float dirt=1.-smoothstep(.05,.71,panelPos.y+seed*.26);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.076,.047),dirt*.62);
      diffuseColor.rgb*=.94+seed*.12;`,
        )
    }
  shell.traverse((part) => {
    part.castShadow = !economy
    part.receiveShadow = true
  })
  root.add(shell, shadow(v.radius * 3, v.length * 1.3))
  root.userData.dispose = () => body.dispose()
  root.userData.update = () => {
    root.position.set(v.x, 0, v.z)
    root.rotation.set(0, v.yaw, v.kind === 'bike' ? -v.turning * clamp(v.v / 36, -0.22, 0.22) : 0, 'YXZ')
    for (const a of shell.children)
      a.rotation.set(-v.spin, a.name.includes('Front') ? -v.turning * 0.39 : 0, 0, 'YXZ')
    body.color.setScalar(0.54 + 0.006 * v.hp)
  }
  return root
}
export function renderFleet(client, g, active) {
  if (!cache || g.phase !== 'ground') return
  for (const v of g.vehicles || []) {
    if (v !== g.vehicle && distance(g.player, v) > (client.economy ? 52 : 85)) continue
    active.add(v)
    let obj = client.models.get(v)
    if (!obj) {
      obj = instantiate(v, client.economy)
      client.scene.add(obj)
      client.models.set(v, obj)
    }
    obj.userData.update()
  }
}
export function chaseCamera(g, camera) {
  const v = g.vehicle,
    s = Math.sin(v.yaw),
    c = Math.cos(v.yaw)
  const target = new T.Vector3(v.x, v.kind === 'truck' ? 2.57 : 1.88, v.z)
  const dist = v.kind === 'bike' ? 4.2 : v.kind === 'truck' ? 7.8 : 6.4
  let d = dist
  while (
    d > 0.5 &&
    !clear(target, { x: v.x + s * d, z: v.z + c * d }, target.y, target.y + 0.36 * d, 0.21, g)
  )
    d -= 0.4
  camera.position.set(v.x + s * d, target.y + 0.36 * d, v.z + c * d)
  camera.lookAt(v.x - s * 3.2, target.y - 0.18, v.z - c * 3.2)
}
