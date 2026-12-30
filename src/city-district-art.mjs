import * as T from 'three'
import { paint, randomSource } from './world-art.mjs'

const panels = [
  ['HÔPITAL SAINT-ROCH', '#096364', 'URGENCES   •   24 H / 24'],
  ['POLICE NATIONALE', '#183962', 'COMMISSARIAT DU PORT'],
  ['MÉTRO DU FORT', '#153746', 'M2   •   CORRESPONDANCES'],
  ['MARCHÉ DES DOCKS', '#844528', 'HALLES CENTRALES   •   1927'],
  ['←   SOINS', '#9d3e2d', 'ACCÈS RÉSERVÉ'],
  ['IMAGERIE   →', '#236368', 'RADIOLOGIE   /   SCANNER'],
  ['←   BRIGADE', '#253f57', 'OFFICIERS DE PERMANENCE'],
  ['GARDE À VUE   →', '#213b56', 'ZONE DE SÛRETÉ'],
  ['←   GUICHET', '#123949', 'TICKETS   /   BILLETES'],
  ['BILLETS   →', '#135244', 'QUAIS 1 – 2'],
  ['PRIMEUR', '#48522a', 'FRUITS   •   LÉGUMES'],
  ['ÉPICERIE', '#7e3425', 'PRODUITS LOCAUX'],
  ['SORTIE', '#1a6144', 'ISSUE DE SECOURS'],
  ['SORTIE', '#1a6144', 'ISSUE DE SECOURS'],
  ['ACCUEIL', '#354647', 'INFORMATIONS'],
  ['QUARANTAINE', '#ac3922', 'ZONE CONTAMINÉE'],
]

export function districtTextures() {
  const rand = randomSource(511)
  const wayfinding = paint(1024, 2048, (c) => {
    function text(t, x, y, size, color = '#f4f3e8', limit = 475) {
      c.fillStyle = color
      c.textAlign = 'center'
      c.font = '900 ' + size + 'px "Barlow Condensed", sans-serif'
      c.fillText(t, x, y, limit)
    }
    function fill(color, x, y, w, h) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    panels.forEach(([title, bg, sub], i) => {
      c.save()
      c.translate((i % 2) * 512, (i >> 1) * 128)
      fill(bg, 0, 0, 512, 128)
      fill('#ffffff69', 9, 9, 494, 2)
      fill('#ffffff5e', 9, 117, 494, 2)
      for (const x of [14, 494]) for (const y of [16, 104]) fill('#1a1d22', x, y, 4, 4)
      text(title, 256, 77, 64)
      text(sub, 256, 106, 23, '#f2e7b6')
      c.restore()
    })
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate((i % 2) * 512, 1024 + (i >> 1) * 512)
      fill(['#ded9bf', '#47392c', '#0a181f', '#231e19'][i], 0, 0, 512, 512)
      if (i === 0) {
        fill('#162c3c', 0, 0, 512, 68)
        text('M2    PLAN DU RÉSEAU', 256, 50, 42)
        for (let j = 0; j < 3; j++) {
          const color = ['#942b1c', '#174668', '#468756'][j]
          c.beginPath()
          for (let k = 0; k < 8; k++) {
            const x = 35 + k * 62,
              y = 134 + 93 * j + Math.sin(k * 1.1 + j) * 88
            c.lineTo(x, y)
          }
          c.lineWidth = 11
          c.strokeStyle = color
          c.stroke()
          for (let k = 0; k < 8; k++) {
            const x = 35 + k * 62,
              y = 134 + 93 * j + Math.sin(k * 1.1 + j) * 88
            c.beginPath()
            c.arc(x, y, 7, 0, Math.PI * 2)
            c.fillStyle = '#fffcde'
            c.fill()
            text(
              ['Nord', 'Môle', 'Fort', 'Port', 'Place', 'Jardin', 'Plage', 'Docks'][k],
              x,
              y + 22,
              15,
              '#151921',
            )
          }
        }
        fill('#8e422d', 0, 449, 512, 63)
        text('TRAFIC INTERROMPU', 256, 493, 38)
      } else if (i === 1) {
        for (let j = 0; j < 11; j++) {
          c.save()
          c.translate(25 + (j % 3) * 153 + rand() * 22, 32 + Math.floor(j / 3) * 130)
          c.rotate(rand() * 0.35 - 0.2)
          fill(j % 3 ? '#c2bbab' : '#bfa67a', 0, 0, 129, 130)
          fill('#2c3237', 10, 11, 45, 57)
          fill('#655a48', 21, 19, 23, 26)
          fill('#716550', 14, 45, 38, 19)
          for (let k = 0; k < 15; k++) fill('#352e25', k < 9 ? 62 : 10, 11 + k * 7, k < 9 ? 55 : 100, 2)
          fill('#a42a23', 58, 3, 8, 7)
          c.restore()
        }
        fill('#90281e', 65, 359, 375, 65)
        text('AVIS DE RECHERCHE', 252, 404, 36)
      } else if (i === 2) {
        for (let j = 0; j < 32; j++) {
          fill('#23414b', j * 16, 0, 1, 512)
          fill('#244147', 0, j * 16, 512, 1)
        }
        text('URGENCES    /    MONITEUR', 255, 61, 34, '#5fc4be')
        for (let j = 0; j < 3; j++) {
          c.strokeStyle = ['#7dd48f', '#77bad1', '#e8a555'][j]
          c.lineWidth = 3
          c.beginPath()
          for (let k = 0; k < 360; k++) {
            c.lineTo(24 + k, 142 + j * 120 + Math.sin(k * 0.1) * 5 - (k % 92 > 86 ? 52 : 0))
          }
          c.stroke()
          text(['78', '98', '23'][j], 447, 164 + j * 120, 68, c.strokeStyle)
        }
        text('SECTEUR 03   —   AUCUN SIGNAL', 255, 486, 24)
      } else {
        for (let j = 0; j < 10; j++) {
          fill('#433429', 0, 49 * j + 15, 512, 40)
          text(
            ['PÊCHES   2,50', 'ORANGES   1,70', 'TOMATES   3,00', 'CITRONS   1,25'][j % 4],
            256,
            j * 49 + 46,
            32,
            '#f5cb91',
          )
        }
      }
      c.restore()
    }
    for (let i = 0; i < 17500; i++)
      fill(i % 2 ? '#eeead024' : '#15161236', rand() * 1024, rand() * 2048, rand() * 3, rand() * 4)
  })
  wayfinding.anisotropy = 4
  const tile = paint(512, 512, (c) => {
    c.fillStyle = '#898c80'
    c.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 512; x += 64)
      for (let y = 0; y < 512; y += 32) {
        c.fillStyle = ['#eae6d9', '#edece0', '#f0ede7', '#e7e5df'][Math.floor(rand() * 4)]
        c.fillRect(x, y, 63, 31)
        c.fillStyle = '#fff9'
        c.fillRect(x + 1, y + 1, 61, 1)
        c.fillStyle = '#241c152a'
        c.fillRect(x, y + 30, 63, 1)
      }
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = '#5e4d3911'
      c.fillRect(rand() * 512, rand() * 512, 1 + rand() * 3, rand() * 12)
    }
  })
  return { wayfinding, tile }
}

export function print(b, index, x, y, z, width, height, angle = 0) {
  const poster = index >= 16,
    row = index >> 1
  b.wall(
    x,
    y,
    z,
    width,
    height,
    angle,
    0xffffff,
    'wayfinding',
    0.491,
    poster ? 0.245 : 0.058,
    (index % 2) * 0.5 + 0.004,
    poster ? 0.253 - (row - 8) * 0.25 : 1 - (row + 1) / 16 + 0.002,
  )
}

// Each district's tiled floor bakes local contact and light spill into its
// colour map. Roughness, reflected sky, rain at thresholds and sun stay live.
export function wardFloor(group, site, texture, accent, night) {
  const { width: w, depth: d, parts } = site
  const r = randomSource(159 + site.x + site.z)
  const map = paint(1024, 768, (c, width, height) => {
    c.scale(width / w, height / d)
    c.translate(w * 0.5, d * 0.5)
    c.fillStyle = '#6c7674'
    c.fillRect(-w / 2, -d / 2, w, d)
    const step = site.id === 'metro' ? 0.51 : 0.83
    for (let x = -w / 2; x < w / 2; x += step)
      for (let z = -d / 2; z < d / 2; z += step) {
        const shades =
          site.id === 'market'
            ? ['#b0927a', '#aa8569', '#91674b', '#aa896c']
            : site.id === 'police'
              ? ['#929a98', '#999f9a', '#a29a8c', '#9e9a96']
              : ['#b5b4aa', '#a8aba5', '#aeb0a9', '#a8aba4']
        c.fillStyle = shades[Math.floor(r() * 4)]
        c.fillRect(x, z, step - 0.021, step - 0.021)
      }
    c.fillStyle = '#' + accent.toString(16).padStart(6, '0')
    for (const s of [-1, 1]) {
      c.fillRect(s * 1.45, -10, 0.16, 20)
      c.fillRect(-14, s * 1.28, 28, 0.12)
    }
    for (let j = 0; j < 11500; j++) {
      c.fillStyle = j % 3 ? '#15191619' : '#dbdbbc29'
      c.fillRect(r() * w - w / 2, r() * d - d / 2, r() * 0.12, r() * 0.13)
    }
    for (const { u, v, a, b } of parts) {
      for (const spread of [0.08, 0.17, 0.29, 0.49, 0.79, 1.21]) {
        c.fillStyle = '#0e151622'
        c.fillRect(u - a / 2 - spread, v - b / 2 - spread, a + spread * 2, b + spread * 2)
      }
    }
    for (const x of [-8, 0, 8])
      for (const z of [-5, 0, 5]) {
        const light = c.createRadialGradient(x, z, 0, x, z, 4.7)
        light.addColorStop(0, night ? '#f5c485aa' : '#d7f0e968')
        light.addColorStop(1, '#c7eef100')
        c.fillStyle = light
        c.fillRect(x - 5, z - 5, 10, 10)
      }
    // Rub marks, tile cracks and sediment at the four thresholds.
    for (let i = 0; i < 215; i++) {
      let x = (r() - 0.5) * w,
        z = (r() - 0.5) * d
      const length = r() * 0.82
      c.beginPath()
      c.moveTo(x, z)
      for (let j = 0; j < 5; j++) {
        x += length * r() * 0.47
        z += length * (r() - 0.41) * 0.38
        c.lineTo(x, z)
      }
      c.lineWidth = 0.014 + r() * 0.02
      c.strokeStyle = '#1f221c45'
      c.stroke()
    }
    for (let s of [-1, 1]) {
      for (let j = 0; j < 560; j++) {
        c.fillStyle = '#41332529'
        const m = r() ** 2 * 0.28
        const edge = (r() - 0.5) * 4.6
        const inset = r() ** 3 * 3.86
        const along = j % 2 === 0
        c.fillRect(along ? edge : s * (w * 0.5 - inset), along ? s * (d * 0.5 - inset) : edge, m, m * 0.53)
      }
    }
    for (let j = 0; j < 24; j++) {
      c.save()
      c.translate(-0.97 + Math.sin(j * 0.35) * 0.66 + (j % 2 ? 0.13 : -0.13), -d / 2 + j * 0.64)
      c.rotate(Math.cos(j * 0.35) * -0.43)
      c.fillStyle = '#49211ca0'
      for (let k = 0; k < 8; k++) c.fillRect(-0.055, k * 0.038, 0.11, 0.025)
      c.restore()
    }
    for (let n = 0; n < 3; n++) {
      const x = r() * w * 0.7 - w * 0.35,
        z = r() * d * 0.75 - d * 0.375
      for (let j = 0; j < 128; j++) {
        c.fillStyle = '#47180691'
        const size = 0.21 * r() ** 3
        c.beginPath()
        c.arc(x + (r() - 0.5) * r() * 2.9, z + (r() - 0.5) * r() * 2.4, size, 0, Math.PI * 2)
        c.fill()
      }
    }
  })
  map.anisotropy = 4
  const surface = texture.clone()
  surface.repeat.set(w / 3, d / 3)
  const floor = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshStandardMaterial({
      map,
      bumpMap: surface,
      bumpScale: 0.006,
      roughness: 0.43,
      metalness: 0.03,
      envMapIntensity: 0.35,
    }),
  )
  floor.rotation.x = -Math.PI * 0.5
  floor.position.y = 0.026
  floor.receiveShadow = true
  group.add(floor)
}
