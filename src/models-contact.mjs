import * as T from 'three'
import { blades, readBlade } from './blade-catalog.mjs'
import { readGrenade, release } from './throwable-catalog.mjs'
import { createBlade } from './models-blades.mjs'
import { createThrowable } from './models-throwables.mjs'
import { flightGrip } from './models-gloves.mjs'
import { liftWrist } from './models-motion.mjs'

// Les gestes sont écrits une fois, en repère de regard : position de la paume,
// direction du manche, direction du tranchant. La vue à la première personne
// et le corps des équipiers lisent les mêmes poses, au même instant.
const V = (a) => new T.Vector3(...a)
function pose(at, along, edge) {
  const y = V(along).normalize()
  const z = V(edge).negate()
  z.addScaledVector(y, -z.dot(y)).normalize()
  const x = new T.Vector3().crossVectors(y, z)
  return { at: V(at), turn: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)) }
}
// Cinq repères : sortie, armé, contact, fin de course, rangement.
const motions = {
  stab: [
    pose([0.36, -0.46, -0.2], [-0.15, 0.5, -0.9], [0, -0.9, -0.5]),
    pose([0.17, -0.15, -0.33], [-0.3, 0.5, -0.8], [-0.1, -1, -0.2]),
    pose([0.06, -0.12, -0.44], [-0.2, 0.42, -0.9], [-0.25, -1, -0.2]),
    pose([0.05, -0.135, -0.42], [-0.28, 0.36, -0.9], [-0.45, -1, -0.1]),
    pose([0.34, -0.5, -0.22], [-0.1, 0.4, -0.9], [0, -0.9, -0.4]),
  ],
  slash: [
    pose([0.44, -0.5, -0.24], [0.3, 0.85, 0.2], [-0.4, 0.2, -0.9]),
    pose([0.26, -0.06, -0.41], [0.5, 0.86, 0.12], [-0.78, 0.35, -0.52]),
    pose([0.1, -0.13, -0.47], [-0.16, 0.64, -0.76], [-0.95, -0.3, -0.1]),
    pose([-0.1, -0.17, -0.45], [-0.84, 0.16, -0.5], [-0.45, -0.55, 0.7]),
    pose([-0.22, -0.56, -0.26], [-0.8, -0.3, -0.4], [-0.3, -0.7, 0.6]),
  ],
  chop: [
    pose([0.36, -0.5, -0.24], [0.15, 0.9, 0.1], [-0.1, 0.1, -1]),
    pose([0.235, -0.015, -0.37], [0.24, 0.93, 0.27], [-0.1, 0.27, -0.95]),
    pose([0.1, -0.12, -0.46], [-0.14, 0.7, -0.7], [-0.05, -0.7, -0.7]),
    pose([0.05, -0.2, -0.44], [-0.2, 0.34, -0.92], [-0.05, -0.92, -0.34]),
    pose([0.12, -0.58, -0.28], [-0.1, 0.2, -0.95], [0, -0.95, -0.2]),
  ],
  swing: [
    pose([0.36, -0.52, -0.28], [0.5, 0.8, 0.1], [-0.6, 0.3, -0.7]),
    pose([0.22, -0.105, -0.42], [0.66, 0.74, 0.05], [-0.7, 0.6, -0.4]),
    pose([0.055, -0.17, -0.49], [-0.1, 0.6, -0.78], [-1, -0.05, -0.05]),
    pose([-0.07, -0.17, -0.47], [-0.84, 0.36, -0.4], [-0.35, 0.05, 0.93]),
    pose([-0.28, -0.55, -0.32], [-0.9, 0.1, -0.3], [-0.3, 0, 0.9]),
  ],
  heavy: [
    pose([0.3, -0.56, -0.3], [0.2, 0.9, 0.1], [-0.2, 0.1, -0.95]),
    pose([0.15, -0.07, -0.44], [0.25, 0.95, 0.2], [-0.15, 0.2, -0.96]),
    pose([0.05, -0.16, -0.5], [-0.09, 0.7, -0.7], [-0.05, -0.7, -0.7]),
    pose([0.02, -0.23, -0.48], [-0.14, 0.34, -0.92], [-0.05, -0.92, -0.34]),
    pose([0.05, -0.68, -0.34], [-0.08, 0.2, -0.95], [0, -0.95, -0.2]),
  ],
  // Estoc long : les deux mains poussent la hampe dans l'axe du regard.
  thrust: [
    pose([0.32, -0.5, -0.16], [-0.1, 0.55, -0.83], [0, -0.85, -0.5]),
    pose([0.26, -0.29, -0.15], [-0.26, 0.28, -0.92], [-0.05, -1, -0.3]),
    pose([0.2, -0.27, -0.46], [-0.3, 0.3, -0.9], [-0.05, -1, -0.3]),
    pose([0.21, -0.28, -0.38], [-0.3, 0.3, -0.9], [-0.05, -1, -0.3]),
    pose([0.3, -0.56, -0.2], [-0.1, 0.45, -0.88], [0, -0.88, -0.45]),
  ],
  toss: [
    pose([0.3, -0.44, -0.3], [-0.1, 1, 0.05], [-0.5, 0, -0.85]),
    pose([0.2, -0.05, -0.41], [0.16, 0.9, 0.42], [-0.5, 0.25, -0.82]),
    pose([0.1, -0.035, -0.53], [-0.15, 0.55, -0.82], [-0.4, -0.75, -0.5]),
    pose([-0.02, -0.21, -0.5], [-0.25, -0.1, -0.96], [-0.3, -0.95, 0]),
    pose([0.06, -0.56, -0.34], [-0.2, 0, -0.95], [-0.3, -0.95, 0]),
  ],
}
// Une arme brandie reste lisible avant de partir, puis accélère au contact.
export function phaseOf(u, contact) {
  const marks = [0, contact * 0.58, contact, contact + (1 - contact) * 0.34, 1]
  let i = 0
  while (i < 3 && u > marks[i + 1]) i++
  const t = Math.min(1, Math.max(0, (u - marks[i]) / (marks[i + 1] - marks[i])))
  return [i, [1 - (1 - t) ** 3, t ** 1.9, 1 - (1 - t) ** 2, t * t * (3 - 2 * t)][i]]
}
export function sample(motion, u, contact, at, turn) {
  const [i, t] = phaseOf(u, contact)
  const row = motions[motion]
  at.lerpVectors(row[i].at, row[i + 1].at, t)
  turn.slerpQuaternions(row[i].turn, row[i + 1].turn, t)
}

// Le poing de vol serre une barre portée par son axe X local. On aligne cette
// barre sur le manche ; le poignet, articulé, renvoie la manche vers le coude.
const bar = new T.Vector3(0, -0.032, -0.059)
const joint = new T.Vector3(0, -0.008, 0.034)
const elbow = [0.33, -0.56, 0.06]
const up = new T.Vector3(0, 1, 0)
const aim = new T.Vector3(),
  spot = new T.Vector3(),
  back = new T.Quaternion(),
  full = new T.Quaternion()
function articulate(hand, along) {
  const stiff = hand.getObjectByName('Poignet HALO')
  const geometry = stiff.geometry,
    p = geometry.attributes.position
  const index = new Uint16Array(p.count * 4),
    weight = new Float32Array(p.count * 4)
  for (let i = 0; i < p.count; i++) {
    const t = spot.fromBufferAttribute(p, i).sub(joint).dot(along)
    const k = T.MathUtils.smoothstep(t, -0.012, 0.062)
    index[i * 4 + 1] = 1
    weight[i * 4] = 1 - k
    weight[i * 4 + 1] = k
  }
  geometry.setAttribute('skinIndex', new T.BufferAttribute(index, 4))
  geometry.setAttribute('skinWeight', new T.BufferAttribute(weight, 4))
  const palm = new T.Bone(),
    arm = new T.Bone()
  arm.position.copy(joint)
  palm.add(arm)
  const mesh = new T.SkinnedMesh(geometry, stiff.material)
  mesh.name = stiff.name
  mesh.frustumCulled = false
  mesh.add(palm)
  hand.add(mesh)
  stiff.removeFromParent()
  hand.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton([palm, arm]))
  return arm
}
function fist(side) {
  const hand = flightGrip(side)
  const brake = hand.getObjectByName('Commande de frein')
  const along = new T.Vector3(side * 0.132, -0.198, 0.237).normalize()
  const arm = articulate(hand, along)
  arm.userData.rest = new T.Vector3()
  const wrist = new T.Group()
  wrist.name = side > 0 ? 'Main droite · contact' : 'Main gauche · contact'
  const basis = new T.Matrix4().makeBasis(
    new T.Vector3(0, -side, 0),
    new T.Vector3(side, 0, 0),
    new T.Vector3(0, 0, 1),
  )
  hand.quaternion.setFromRotationMatrix(basis)
  // Prise en biais dans la paume, comme une vraie poignée d'outil.
  hand.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.24))
  hand.position.copy(bar).applyQuaternion(hand.quaternion).negate()
  wrist.add(hand)
  const held = along.clone().applyQuaternion(hand.quaternion)
  wrist.userData = {
    close(k) {
      hand.userData.hold(k)
      brake.visible = false
    },
    // La paume préfère sa prise naturelle sur le manche. Quand le poignet
    // arriverait en butée, elle tourne juste assez pour garder le coude en bas.
    roll(turn, at, base = 0.25) {
      spot.copy(wrist.position).applyQuaternion(turn).add(at)
      aim.set(side * elbow[0], elbow[1], elbow[2]).sub(spot).normalize()
      aim.applyQuaternion(back.copy(turn).invert())
      let best = Infinity,
        angle = 0
      for (let i = -32; i <= 32; i++) {
        const d = i * 0.085
        arm.userData.rest.copy(held).applyAxisAngle(up, side * (base + d))
        const over = Math.max(0, arm.userData.rest.angleTo(aim) - 0.95)
        const cost = over * over * 5 + d * d * 0.35
        if (cost < best) {
          best = cost
          angle = d
        }
      }
      // Raffiner entre deux essais pour que le poignet ne saute pas.
      const price = (d) => {
        arm.userData.rest.copy(held).applyAxisAngle(up, side * (base + d))
        return Math.max(0, arm.userData.rest.angleTo(aim) - 0.95) ** 2 * 5 + d * d * 0.35
      }
      const l = price(angle - 0.085),
        r = price(angle + 0.085)
      if (l + r - 2 * best > 1e-6) angle += (0.0425 * (l - r)) / (l + r - 2 * best)
      wrist.rotation.y = side * (base + angle)
      aim.applyQuaternion(full.copy(wrist.quaternion).multiply(hand.quaternion).invert())
      arm.quaternion.setFromUnitVectors(along, aim)
    },
    dispose() {
      hand.traverse((o) => {
        o.geometry?.dispose()
        o.skeleton?.dispose()
      })
    },
  }
  wrist.userData.close(1)
  return wrist
}
const grips = {
  // Éloignement de la main gauche sous la droite, puis fermeture des doigts.
  batte: [-0.108, 0.74],
  hache: [-0.235, 0.74],
  masse: [-0.245, 0.74],
  barbelee: [-0.108, 0.74],
  lance: [-0.3, 0.78],
  engrenage: [-0.215, 0.7],
  pelle: [-0.27, 0.72],
}
const closure = { couteau: 0.78, machette: 0.76, marteau: 0.76, biche: 0.84, hachette: 0.75, sabre: 0.78, surin: 0.78, planche: 0.66, cle: 0.78 }

// Le jeu de mains se dessine dans la scène de l'arme. Deux mains au plus,
// un objet à la fois : trois à six appels de dessin pendant le geste, zéro après.
export function contactRig(scene) {
  const group = new T.Group()
  group.name = 'Geste de contact'
  const held = new T.Group()
  const right = fist(1),
    left = fist(-1)
  group.add(held)
  held.add(right, left)
  scene.add(group)
  const models = new Map()
  let shown
  const show = (key, make) => {
    if (!models.has(key)) {
      const m = make()
      models.set(key, m)
      held.add(m)
    }
    shown = models.get(key)
    for (const m of models.values()) m.visible = m === shown
  }
  const at = new T.Vector3(),
    turn = new T.Quaternion()
  return {
    group,
    // Renvoie l'effacement de l'arme à feu, de 0 à 1.
    update(p, { economy = false, aspect = 1.78 } = {}) {
      const id = readBlade(p.blade),
        b = blades[id]
      const striking = p.melee > 0 && b.contact > 0
      const tossing = !striking && p.toss > 0
      group.visible = striking || tossing
      if (!group.visible) return 0
      const u = striking ? p.melee : p.toss,
        contact = striking ? b.contact : release
      if (striking) {
        show('lame-' + id + economy, () => createBlade(id, economy))
        sample(b.motion, u, contact, at, turn)
        const grip = grips[id]
        left.visible = !!grip
        if (grip) left.position.set(0, grip[0], 0)
        right.userData.close(grip ? grip[1] : closure[id])
        left.userData.close(grip?.[1] ?? 1)
      } else {
        const kind = p.flare ? 'fusee' : readGrenade(p.grenade)
        show('engin-' + kind + economy, () => createThrowable(kind, economy))
        sample('toss', u, contact, at, turn)
        left.visible = false
        // La paume s'ouvre au lâcher ; l'engin vole alors dans le monde.
        shown.visible = u < release
        right.userData.close(u < release ? 0.6 : 0.6 - Math.min(0.5, (u - release) * 5))
      }
      // Sur un écran étroit, recentrer pour garder les mains visibles.
      const narrow = Math.min(1, aspect / 1.15)
      held.position.copy(at)
      held.position.x *= narrow
      held.quaternion.copy(turn)
      right.userData.roll(turn, held.position)
      if (left.visible) left.userData.roll(turn, held.position)
      return Math.min(1, u / 0.13, (1 - u) / 0.16)
    },
    dispose() {
      group.removeFromParent()
      right.userData.dispose()
      left.userData.dispose()
    },
  }
}

// Troisième personne. L'arme est rangée sur le corps, dégainée le temps du
// geste. Le repère des poses est celui du regard ; on le ramène à l'épaule.
const shoulder = new T.Vector3(0, 1.5, 0)
const stowed = {
  couteau: ['leg-1', [-0.095, -0.07, 0.01], [3.05, 0, 0.08], 1],
  machette: ['hips', [-0.19, 0.06, 0.05], [2.75, 0.2, -0.05], 0.9],
  batte: ['chest', [0.11, 0.0, 0.33], [0, 0, 0.5], 0.9],
  marteau: ['hips', [-0.195, 0.03, 0.03], [3.0, 0, -0.05], 1],
  biche: ['chest', [0.1, 0.06, 0.335], [0, 0.2, 0.5], 1],
  hachette: ['hips', [-0.2, 0.05, 0.04], [3.0, 0, -0.05], 1],
  hache: ['chest', [0.11, 0.1, 0.335], [0, 0.4, 0.5], 0.9],
  masse: ['chest', [0.11, 0.1, 0.35], [0, 0.4, 0.5], 0.9],
  sabre: ['hips', [-0.2, 0.08, 0.02], [2.6, 0, -0.08], 0.95],
  surin: ['leg-1', [-0.095, -0.07, 0.01], [3.05, 0, 0.08], 1],
  planche: ['chest', [0.11, 0.04, 0.33], [0, 0.2, 0.5], 0.9],
  barbelee: ['chest', [0.11, 0.0, 0.335], [0, 0, 0.5], 0.9],
  lance: ['chest', [0.02, 0.02, 0.33], [0, 0, 0.42], 0.86],
  engrenage: ['chest', [0.11, 0.06, 0.345], [0, 0.4, 0.5], 0.9],
  cle: ['hips', [-0.2, 0.05, 0.04], [3.0, 0, -0.05], 1],
  pelle: ['chest', [0.06, 0.04, 0.335], [0, 1.57, 0.5], 0.86],
}
export function contactFit(actor, economy = false) {
  const mesh = actor.children[0].getObjectForDistance?.(0) ?? actor.children[0]
  const bones = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
  const hand = new T.Group()
  hand.name = 'Arme de contact en main'
  mesh.add(hand)
  const at = new T.Vector3(),
    turn = new T.Quaternion()
  let blade, rest, held, key, kind
  const prepare = (m) => {
    m.castShadow = !economy
    m.receiveShadow = true
    return m
  }
  let stripped = false
  return (p, eyes = false) => {
    const id = readBlade(p.blade)
    if (key !== id) {
      blade?.removeFromParent()
      rest?.removeFromParent()
      blade = rest = null
      key = id
      if (blades[id].contact) {
        hand.add((blade = prepare(createBlade(id, economy))))
        const [bone, place, angle, scale] = stowed[id]
        rest = prepare(createBlade(id, economy))
        rest.position.set(...place)
        rest.rotation.set(...angle)
        rest.scale.setScalar(scale)
        rest.name = 'Arme rangée'
        bones[bone].add(rest)
      }
    }
    const alive = !p.dead && !p.down && !p.carryPose
    const striking = alive && !!blade && p.melee > 0
    const tossing = alive && !striking && p.toss > 0
    if (rest) rest.visible = !striking && !eyes
    if (blade) blade.visible = striking
    if (held) held.visible = false
    hand.visible = (striking || tossing) && !eyes
    const b = blades[id]
    const free = hand.visible && striking && b.hands === 2
    // À deux mains, l'arme à feu passe dans le dos le temps du geste.
    if (bones.receiver && (free || stripped)) bones.receiver.visible = !free && !p.haul
    stripped = free
    if (!hand.visible) return
    if (striking) sample(b.motion, p.melee, b.contact, at, turn)
    else {
      const wanted = p.flare ? 'fusee' : readGrenade(p.grenade)
      if (kind !== wanted) {
        held?.removeFromParent()
        hand.add((held = prepare(createThrowable((kind = wanted), economy))))
      }
      held.visible = p.toss < release
      sample('toss', p.toss, release, at, turn)
    }
    const crouch = 0.42 * Math.min(1, Math.max(0, p.crouch || 0))
    // Le bras porte l'amplitude ; l'inclinaison suit le regard du joueur.
    at.y *= 1.15
    at.z *= 0.98
    const tilt = (p.pitch || 0) * 0.55
    const c = Math.cos(tilt),
      s = Math.sin(tilt)
    const y = at.y * c - at.z * s,
      z = at.y * s + at.z * c
    at.set(at.x + 0.05, shoulder.y - crouch + Math.max(-0.62, y), z)
    liftWrist(bones, 1, at.x, at.y, at.z)
    if (striking && b.hands === 2) {
      const grip = new T.Vector3(0, grips[id][0], 0).applyQuaternion(turn).add(at)
      liftWrist(bones, -1, grip.x, grip.y, grip.z)
    }
    hand.position.copy(at)
    hand.quaternion.copy(turn)
  }
}
