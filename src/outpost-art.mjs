import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { radio } from './outpost.mjs'

let template
export async function preparePost() {
  template ??= (await new GLTFLoader().loadAsync(new URL('./art/post.glb', import.meta.url).href)).scene
}

export function updatePost(client, g) {
  let group = client.radio
  if (!g.post || g.phase !== 'ground') {
    if (group) group.visible = false
    return
  }
  if (!group && template) {
    group = client.radio = template.clone()
    group.position.set(radio.x, 0, radio.z)
    const beacon = new T.Mesh(new T.SphereGeometry(0.083, 10, 6), new T.MeshBasicMaterial())
    beacon.position.set(1.425, 5.08, 0)
    group.add(beacon)
    group.userData.beacon = beacon
    client.addModel(group)
  }
  if (group) {
    group.visible = true
    const light = group.userData.beacon
    light.material.color.set(
      g.post.status === 'safe' ? 0x74ffbd : g.post.status === 'alarm' ? 0xff6026 : 0xffdd8d,
    )
    light.visible =
      g.post.status !== 'lost' &&
      (g.post.status !== 'alarm' || !client.settings.flashes || Math.sin(g.time * 7) > 0)
  }
}
