import { stockShelf } from './shelf-goods.mjs'
import { sign } from './paris-street.mjs'
import { programs, signOf, tongues, exits } from './earth-program.mjs'
import { loftFront, masonry } from './earth-lofts-art.mjs'
import { homeware } from './loft-furniture.mjs'
import { rearShop } from './earth-shops-art.mjs'

// Rez-de-chaussée générés : enveloppe, devanture selon l'usage, puis chaque
// meuble du plan. Tout est bâti ici, en cotes réelles, sans marque.
const steel = 0x3a3f3e, chrome = 0xa9adab, oak = 0x8a6443, pale = 0xb99a72, white = 0xdcdcd4, dark = 0x26292a
const looks = {
  epicerie: [0xc9c3b2, 0xb9b2a2, 0x7c8560], pharmacie: [0xdfe3dd, 0xc8d0cc, 0xa9c4bd], quincaillerie: [0xb5ab98, 0x9a948a, 0x80705a], cafe: [0xb89a78, 0x8c6a4c, 0x6b4630],
  boulangerie: [0xdccbaa, 0xc2a582, 0xa87f50], laverie: [0xcfd8da, 0xaebcc0, 0x88a9b6], friperie: [0xd6c6c2, 0xa88f7c, 0xa58a98], cycles: [0xa9aa9f, 0x8b8b84, 0x66786a],
  residence: [0xcbbda4, 0xb3a68f, 0x8a7558], medecin: [0xd8dfda, 0xc0ccc8, 0x9bbab4], bureau: [0xc6c8c4, 0x8f9696, 0x8b959c], entrepot: [0xa5a298, 0x8a8880, 0x77756c],
}
const cloths = [0x6d4038, 0x38506a, 0x8d8a78, 0x2e3536, 0xa2764a, 0x5a6b4a, 0xb9b3a4, 0x74506e]

const pieces = {
  rayon(o) {
    const { A, C, H, part, rows, kind } = o
    part(-A / 2 + 0.03, H / 2, 0, 0.05, H, C, 0x8f8f86, 'steel')
    for (const c of [-1, 1]) part(0, H / 2, c * (C / 2 - 0.02), A, H, 0.035, 0x7c7d76, 'steel')
    for (let c = -C / 2 + 1.1; c < C / 2 - 0.6; c += 1.1) part(-A / 2 + 0.06, H / 2, c, 0.05, H, 0.05, steel, 'steel')
    rows(H > 1.6 ? 4 : 3, 0.16, (H - 0.24) / (H > 1.6 ? 4 : 3), 0, A - 0.1, kind)
  },
  gondole(o) {
    const { A, C, H, part, rows, kind } = o
    part(0, H / 2, 0, 0.05, H, C, 0x8f8f86, 'steel')
    part(0, 0.06, 0, A, 0.12, C, steel)
    for (const s of [-1, 1]) rows(3, 0.14, (H - 0.16) / 3, s * A * 0.26, A * 0.44, kind)
    for (const c of [-1, 1]) part(0, H / 2, c * (C / 2 - 0.02), A * 0.8, H, 0.03, 0x7c7d76, 'steel')
  },
  comptoir(o) {
    const { A, C, H, part, accent, lit } = o
    part(-0.03, H * 0.48, 0, A - 0.1, H * 0.94, C - 0.06, accent)
    part(0, 0.05, 0, A - 0.12, 0.1, C - 0.1, dark)
    part(0, H - 0.01, 0, A, 0.05, C, pale)
    for (let k = 0; k < 3; k++) part(A / 2 - 0.045, H * 0.5, C * ((k + 0.5) / 3 - 0.5), 0.02, H * 0.62, C / 3 - 0.08, 0x000000 + o.shade(accent, 0.75))
    // Caisse enregistreuse, lecteur et sonnette.
    part(-0.05, H + 0.07, C * 0.3, 0.36, 0.1, 0.38, 0x34383a)
    part(-0.08, H + 0.27, C * 0.3, 0.04, 0.24, 0.34, 0x202426)
    lit(-0.104, H + 0.275, C * 0.3, 0.012, 0.19, 0.28, 0x5d7c74)
    part(0.14, H + 0.03, C * 0.08, 0.1, 0.04, 0.17, 0x2a2d2f)
  },
  froid(o) {
    const { A, C, H, part, lit, rows } = o
    part(-A / 2 + 0.05, H / 2, 0, 0.1, H, C, white)
    part(0, H - 0.1, 0, A, 0.2, C, 0xd2d5d1)
    part(0, 0.14, 0, A, 0.28, C, 0x55595a)
    for (const c of [-1, 1]) part(0, H / 2, c * (C / 2 - 0.03), A, H, 0.06, white)
    const n = Math.max(1, Math.round(C / 0.8))
    for (let k = 0; k <= n; k++) part(A / 2 - 0.02, H / 2 + 0.05, C * (k / n - 0.5) * 0.985, 0.04, H - 0.44, 0.045, 0x2e3335)
    for (let k = 0; k < n; k++) part(A / 2 + 0.02, H * 0.52, C * ((k + 0.86) / n - 0.5), 0.03, 0.42, 0.025, chrome, 'steel')
    lit(A / 2 - 0.12, H - 0.215, 0, 0.05, 0.03, C - 0.16, 0xdff2f4)
    rows(4, 0.3, 0.4, -0.02, A - 0.22, 'supply', 0.5)
  },
  cageots(o) {
    const { A, C, part, rand } = o
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 2; i++) {
        const c = (i - 0.5) * C * 0.5, a = (k - 0.5) * A * 0.48, y = 0.34 + (1 - k) * 0.2
        part(a, y / 2, c, A * 0.44, y, C * 0.46, 0x6b5339)
        part(a, y + 0.07, c, A * 0.46, 0.15, C * 0.48, pale)
        part(a, y + 0.13, c, A * 0.4, 0.05, C * 0.42, 0x3a2f22)
        const tint = [0xa8432f, 0xc98b2e, 0x6f7f35, 0x8a6a41][(i + k * 2 + o.n) % 4]
        for (let q = 0; q < 9; q++) if (rand() < 0.6) o.pipe(a + ((q % 3) - 1) * A * 0.12, y + 0.175, c + (Math.floor(q / 3) - 1) * C * 0.12, 0.078, 0.07, tint)
      }
  },
  tiroirs(o) {
    const { A, C, H, part } = o
    part(-0.02, H / 2, 0, A - 0.04, H, C, white)
    const n = Math.round(C / 0.42)
    for (let k = 0; k < n; k++)
      for (let r = 0; r < 9; r++) {
        const c = C * ((k + 0.5) / n - 0.5), y = 0.16 + r * ((H - 0.2) / 9)
        part(A / 2 - 0.02, y + 0.09, c, 0.03, (H - 0.2) / 9 - 0.02, C / n - 0.02, 0xe6e9e4)
        part(A / 2 + 0.005, y + 0.11, c, 0.02, 0.018, 0.13, chrome, 'steel')
      }
  },
  banc(o) {
    const { A, C, H, part } = o
    part(0, H - 0.03, 0, A, 0.05, C, pale)
    part(-A / 2 + 0.03, H + 0.28, 0, 0.035, 0.32, C, pale)
    for (const c of [-1, 1]) {
      part(0, H / 2 - 0.03, c * (C / 2 - 0.14), A - 0.06, 0.04, 0.05, steel, 'steel')
      for (const a of [-1, 1]) part(a * (A / 2 - 0.05), H / 2 - 0.02, c * (C / 2 - 0.14), 0.04, H - 0.04, 0.04, steel, 'steel')
      part(-A / 2 + 0.03, H + 0.1, c * (C / 2 - 0.14), 0.04, 0.34, 0.04, steel, 'steel')
    }
  },
  panoplie(o) {
    const { A, C, H, part, pipe, rand } = o
    part(-A / 2 + 0.03, H / 2 + 0.1, 0, 0.04, H - 0.3, C, 0x7b6a50)
    part(0, 0.22, 0, A, 0.44, C, 0x5a5a52, 'steel')
    for (let k = 0; k < Math.floor(C / 0.22); k++) {
      const c = -C / 2 + 0.16 + k * 0.22, y = 1 + (k % 3) * 0.16
      if (rand() < 0.3) continue
      const t = k % 4
      if (t === 0) { part(0, y + 0.1, c, 0.03, 0.42, 0.035, pale); part(0, y + 0.33, c, 0.04, 0.05, 0.14, 0x4a4d4e, 'steel') }
      else if (t === 1) { part(0, y + 0.24, c, 0.012, 0.3, 0.1, chrome, 'steel'); part(0, y + 0.03, c, 0.03, 0.13, 0.05, 0xa2402c) }
      else if (t === 2) { part(0, y + 0.1, c, 0.02, 0.3, 0.035, chrome, 'steel'); part(0, y + 0.27, c, 0.022, 0.06, 0.075, chrome, 'steel') }
      else pipe(0.02, y + 0.15, c, 0.17, 0.05, 0xb56a2c)
    }
  },
  'arriere-bar'(o) {
    const { A, C, H, part, rows, lit } = o
    part(0, 0.45, 0, A, 0.9, C, 0x4a3324)
    part(0, 0.92, 0, A + 0.02, 0.04, C, 0x2b2420)
    part(-A / 2 + 0.03, 1.5, 0, 0.03, 1.1, C, 0x6e7f80)
    for (const c of [-1, 1]) part(-0.05, 1.5, c * (C / 2 - 0.03), A * 0.7, 1.16, 0.05, 0x4a3324)
    part(-0.05, H, 0, A * 0.75, 0.06, C, 0x4a3324)
    lit(0.04, H - 0.045, 0, 0.04, 0.02, C - 0.2, 0xffdca0)
    rows(2, 1.22, 0.42, -0.07, A * 0.6, 'supply', 0.66, true)
    // Machine à expresso et tasses.
    part(0.02, 1.13, -C * 0.24, 0.34, 0.38, 0.62, chrome, 'steel')
    part(0.19, 1.05, -C * 0.24, 0.05, 0.06, 0.5, dark)
    for (const c of [-0.14, 0.14]) part(0.24, 1.07, -C * 0.24 + c, 0.14, 0.03, 0.035, 0x3a2a20)
    for (let k = 0; k < 5; k++) o.pipe(0.04, 1.35, -C * 0.24 - 0.22 + k * 0.11, 0.07, 0.06, 0xe9e5da)
  },
  bar(o) {
    const { A, C, H, part, pipe } = o
    part(-0.06, H / 2, 0, A - 0.16, H - 0.06, C - 0.08, 0x5d3f2b)
    const n = Math.max(2, Math.round(C / 0.75))
    for (let k = 0; k < n; k++) part(A / 2 - 0.13, H * 0.52, C * ((k + 0.5) / n - 0.5) * 0.97, 0.03, H * 0.62, C / n - 0.12, 0x75523a)
    part(0, H - 0.01, 0, A, 0.06, C, 0x3b2a20)
    o.rod(A / 2 - 0.02, 0.22, -C / 2 + 0.1, A / 2 - 0.02, 0.22, C / 2 - 0.1, 0.035, 0xb08d4a)
    for (let k = 0; k < n; k++) if ((k + o.n) % 3) pipe(-0.02, H + 0.07, C * ((k + 0.5) / n - 0.5), 0.06, 0.09, [0xe4ded0, 0x8f9b9a][k % 2])
    // Tabourets repoussés contre le zinc.
    for (let k = 0; k < n; k++) {
      const c = C * ((k + 0.5) / n - 0.5)
      if ((k * 7 + o.n) % 5 === 0) continue
      pipe(A / 2 + 0.2, 0.74, c, 0.34, 0.06, 0x6b2f24)
      pipe(A / 2 + 0.2, 0.37, c, 0.05, 0.7, steel, 'steel')
      pipe(A / 2 + 0.2, 0.02, c, 0.36, 0.035, steel, 'steel')
    }
  },
  table(o) {
    const { A, H, part, pipe } = o
    if (o.n % 2) pipe(0, H - 0.015, 0, A, 0.035, pale)
    else part(0, H - 0.015, 0, A, 0.035, A, pale)
    pipe(0, H / 2, 0, 0.07, H - 0.04, steel, 'steel')
    pipe(0, 0.02, 0, 0.44, 0.035, steel, 'steel')
  },
  chaise(o) {
    const { A, H, part, toward } = o
    part(0, H - 0.015, 0, A - 0.02, 0.035, A - 0.02, 0x75523a)
    for (const a of [-1, 1]) for (const c of [-1, 1]) part(a * (A / 2 - 0.05), H / 2, c * (A / 2 - 0.05), 0.032, H, 0.032, 0x3c2c21)
    for (const a of [-1, 1]) part(a * (A / 2 - 0.05), H + 0.21, toward * (A / 2 - 0.05), 0.032, 0.42, 0.032, 0x3c2c21)
    for (const y of [0.2, 0.36]) part(0, H + y, toward * (A / 2 - 0.05), A - 0.1, 0.07, 0.022, 0x75523a)
  },
  'vitrine-froide'(o) {
    const { A, C, H, part, lit, rand } = o
    part(0, 0.36, 0, A, 0.72, C, 0x8d6a41)
    part(0, 0.05, 0, A - 0.08, 0.1, C - 0.06, dark)
    part(-0.02, 0.75, 0, A, 0.05, C, white)
    part(-0.06, H, 0, A * 0.78, 0.035, C, 0x9fb0b2)
    for (const c of [-1, 1]) part(0, (H + 0.75) / 2, c * (C / 2 - 0.015), A - 0.04, H - 0.76, 0.02, 0x8fa3a5)
    part(-0.05, 1, 0, A * 0.66, 0.02, C - 0.08, 0xa9babb)
    for (const c of [-1, 0, 1]) part(A / 2 - 0.03, (H + 0.76) / 2, c * (C / 2 - 0.03), 0.025, H - 0.76, 0.025, chrome, 'steel')
    lit(0.02, H - 0.03, 0, 0.04, 0.018, C - 0.12, 0xffe3b0)
    for (const [y, a] of [[0.8, 0], [1.03, -0.05]])
      for (let k = 0; k < Math.floor(C / 0.17); k++) if (rand() < 0.55) part(a + (rand() - 0.5) * 0.12, y + 0.02, -C / 2 + 0.14 + k * 0.17, 0.15, 0.05, 0.09, [0xb6793a, 0xc9944f, 0x93552a][k % 3])
  },
  panier(o) {
    const { A, C, H, part, rand, rod } = o
    part(-A / 2 + 0.02, H / 2 + 0.2, 0, 0.03, H - 0.4, C, 0xa07a4c)
    for (let r = 0; r < 4; r++) {
      const y = 0.55 + r * 0.38
      part(0, y, 0, A, 0.03, C, pale)
      part(A / 2 - 0.01, y + 0.05, 0, 0.02, 0.09, C, pale)
      for (let k = 0; k < Math.floor(C / 0.15); k++) {
        const c = -C / 2 + 0.1 + k * 0.15
        if (rand() > 0.5) continue
        if (r < 2) o.pipe(0, y + 0.07, c, 0.13, 0.1, [0xa8682f, 0x8f5526][k % 2])
        else rod(-0.1, y + 0.05, c, 0.1, y + 0.3, c, 0.06, 0xbf8441)
      }
    }
  },
  four(o) {
    const { A, C, H, part } = o
    part(-0.02, H / 2, 0, A - 0.04, H, C, 0x9a9d99, 'steel')
    for (let r = 0; r < 3; r++) {
      const y = 0.5 + r * 0.42
      part(A / 2 - 0.01, y, 0, 0.04, 0.3, C * 0.78, 0x2a2624)
      part(A / 2 + 0.03, y + 0.17, 0, 0.03, 0.03, C * 0.7, chrome, 'steel')
    }
    part(A / 2, H - 0.12, -C * 0.3, 0.03, 0.14, 0.26, 0x353a3b)
    o.pipe(-0.1, H + 0.7, 0, 0.24, 1.4, 0x8d908c, 'steel')
  },
  petrin(o) {
    const { A, C, H, part, pipe } = o
    part(0, H - 0.03, 0, A, 0.06, C, 0xcbb389)
    for (const a of [-1, 1]) for (const c of [-1, 1]) part(a * (A / 2 - 0.06), H / 2, c * (C / 2 - 0.07), 0.07, H - 0.06, 0.07, oak)
    part(0, 0.24, 0, A - 0.1, 0.03, C - 0.12, oak)
    for (const c of [-0.5, 0, 0.45]) part(0, 0.42, c, 0.34, 0.32, 0.36, 0xded5c0)
    pipe(-0.1, H + 0.09, C * 0.28, 0.34, 0.18, chrome, 'steel')
    o.rod(0.1, H + 0.03, -0.5, 0.1, H + 0.03, -0.05, 0.06, pale)
  },
  machines(o) {
    const { A, C, H, part, disc } = o
    const n = Math.max(1, Math.round(C / 0.68))
    for (let k = 0; k < n; k++) {
      const c = C * ((k + 0.5) / n - 0.5)
      part(0, H / 2, c, A, H, C / n - 0.03, white)
      part(A / 2 + 0.005, H - 0.09, c, 0.02, 0.13, C / n - 0.06, 0x5f7f92)
      disc(A / 2 + 0.015, 0.43, c, 0.46, 0.05, chrome)
      disc(A / 2 + 0.035, 0.43, c, 0.35, 0.05, 0x1d2528)
      part(A / 2 + 0.02, H - 0.09, c + 0.18, 0.02, 0.05, 0.05, 0xd9a53b)
      if ((k + o.n) % 3 === 0) part(-0.15, H + 0.05, c, 0.3, 0.09, 0.34, cloths[(k + o.n) % 8])
    }
  },
  sechoirs(o) {
    const { A, C, H, part, disc } = o
    const n = Math.max(1, Math.round(C / 0.8))
    for (let k = 0; k < n; k++)
      for (const r of [0, 1]) {
        const c = C * ((k + 0.5) / n - 0.5), y = H * (r * 0.5 + 0.25)
        part(0, y, c, A, H / 2 - 0.02, C / n - 0.03, 0xc4cacb)
        disc(A / 2 + 0.01, y, c, 0.6, 0.05, chrome)
        disc(A / 2 + 0.03, y, c, 0.48, 0.05, 0x22292c)
        part(A / 2 + 0.01, y + H * 0.2, c - 0.26, 0.02, 0.08, 0.14, 0x3f5a68)
      }
  },
  portant(o) {
    const { A, C, H, part, rod, rand } = o
    for (const c of [-1, 1]) {
      rod(0, 0.03, c * (C / 2 - 0.08), 0, H, c * (C / 2 - 0.08), 0.035, chrome)
      part(0, 0.03, c * (C / 2 - 0.08), A - 0.06, 0.04, 0.05, steel, 'steel')
    }
    rod(0, H - 0.05, -C / 2 + 0.08, 0, H - 0.05, C / 2 - 0.08, 0.032, chrome)
    for (let c = -C / 2 + 0.18; c < C / 2 - 0.16; ) {
      if (rand() < 0.2) { c += 0.2; continue }
      const tint = cloths[Math.floor(rand() * 8)], long = 0.62 + rand() * 0.45, thick = 0.035 + rand() * 0.03
      part(0, H - 0.14 - long / 2, c, 0.42, long, thick, tint)
      part(0, H - 0.135, c, 0.3, 0.05, thick * 0.8, tint)
      c += thick + 0.018
    }
    for (let k = 0; k < Math.floor(C / 0.34); k++) if (rand() < 0.5) for (const a of [0.02, 0.14]) part(a, 0.045, -C / 2 + 0.3 + k * 0.34, 0.095, 0.09, 0.27, [0x2c2522, 0x6a452c, 0x8b8b84][k % 3])
  },
  etabli(o) {
    const { A, C, H, part, rand } = o
    part(0, H - 0.03, 0, A, 0.07, C, 0x8a6a48)
    for (const c of [-1, 0, 1]) for (const a of [-1, 1]) part(a * (A / 2 - 0.06), H / 2, c * (C / 2 - 0.08), 0.07, H - 0.06, 0.07, steel, 'steel')
    part(0, 0.22, 0, A - 0.08, 0.03, C - 0.1, 0x6f6b60)
    part(-A / 2 + 0.02, H + 0.55, 0, 0.03, 0.9, C, 0x6d6250)
    for (let k = 0; k < Math.floor(C / 0.26); k++) if (rand() < 0.7) part(-A / 2 + 0.05, H + 0.45 + (k % 3) * 0.14, -C / 2 + 0.2 + k * 0.26, 0.022, 0.26, [0.03, 0.05, 0.09][k % 3], k % 2 ? chrome : 0xa2402c)
    part(A / 2 - 0.15, H + 0.09, C * 0.34, 0.2, 0.15, 0.13, 0x36505f)
    part(A / 2 - 0.06, H + 0.17, C * 0.34, 0.28, 0.04, 0.16, 0x515a5c, 'steel')
    for (let k = 0; k < 4; k++) if (rand() < 0.75) part((rand() - 0.5) * 0.3, H + 0.06, -C * 0.4 + k * C * 0.18, 0.2, 0.11, 0.28, [0xa33c2c, 0x45525a, 0xb58a3a][k % 3])
    for (let k = 0; k < 3; k++) part(0, 0.36, (k - 1) * C * 0.28, 0.42, 0.25, 0.4, [0x6b5339, 0x4f5a55, 0x7a5a36][k])
  },
  velo(o) {
    // Vélo sur pied d'atelier : deux roues de 28 pouces, cadre et fourche.
    const { C, ring, rod, part, n } = o
    const tint = [0x8d2f26, 0x2f5a6b, 0xd0cbb8, 0x3f5f45][n % 4], r = 0.34, y = 0.38
    const b = -C / 2 + 0.38, f = C / 2 - 0.38
    for (const c of [b, f]) ring(0, y, c, r, 0.035, 0x1b1c1d)
    for (const c of [b, f]) ring(0, y, c, r - 0.03, 0.018, chrome)
    const crank = [0, y - 0.04, -0.06], seat = [0, 0.86, -0.2], head = [0, 0.84, f - 0.18]
    for (const [p, q, w] of [[crank, seat, 0.034], [crank, head, 0.038], [seat, head, 0.03], [crank, [0, y, b], 0.022], [seat, [0, y, b], 0.02], [[0, 0.98, f - 0.24], [0, y, f], 0.028]]) rod(...p, ...q, w, tint)
    rod(...seat, 0, 0.97, -0.235, 0.026, chrome)
    part(0, 0.99, -0.25, 0.14, 0.05, 0.25, 0x241f1d)
    rod(-0.27, 1, f - 0.28, 0.27, 1, f - 0.28, 0.026, chrome)
    ring(0.05, y - 0.04, -0.06, 0.09, 0.016, chrome)
    rod(0.05, y - 0.04, -0.06, 0.05, y - 0.19, 0.02, 0.02, chrome)
    rod(0, 0.02, -0.02, 0, 0.5, -0.06, 0.05, steel)
    part(0, 0.02, 0, 0.5, 0.04, 0.4, steel, 'steel')
  },
  pneus(o) {
    const { A, C, H, part, ring } = o
    for (const c of [-1, 1]) for (const a of [-1, 1]) part(a * (A / 2 - 0.03), H / 2, c * (C / 2 - 0.03), 0.045, H, 0.045, steel, 'steel')
    for (const y of [0.35, 1.05]) {
      for (const a of [-0.14, 0.14]) part(a, y, 0, 0.04, 0.04, C, steel, 'steel')
      for (let k = 0; k < Math.floor((C - 0.2) / 0.13); k++) if ((k * 5 + o.n) % 7) ring(0, y + 0.3, -C / 2 + 0.16 + k * 0.13, 0.32, 0.05, 0x1c1c1c, true)
    }
    part(0, H - 0.03, 0, A, 0.04, C, 0x7c7d76, 'steel')
    for (let k = 0; k < 3; k++) part(0, H + 0.12, (k - 1) * 0.55, 0.38, 0.26, 0.42, 0xa98a60)
  },
  boites(o) {
    const { A, C, H, part } = o
    part(-0.02, 1.15, 0, A - 0.04, 0.96, C, 0x6e5b45)
    const n = Math.round(C / 0.3)
    for (let k = 0; k < n; k++)
      for (let r = 0; r < 4; r++) {
        const c = C * ((k + 0.5) / n - 0.5) * 0.97, y = 0.8 + r * 0.235
        part(A / 2 - 0.03, y, c, 0.025, 0.2, C / n - 0.03, 0xb3a078)
        part(A / 2 - 0.012, y + 0.05, c, 0.012, 0.022, 0.16, dark)
        part(A / 2 - 0.012, y - 0.03, c, 0.01, 0.03, 0.09, 0xe6e0cd)
        if ((k * 5 + r * 3 + o.n) % 7 === 0) part(A / 2 + 0.03, y + 0.05, c, 0.1, 0.012, 0.12, 0xf0eee2)
      }
    part(0, 0.32, 0, A - 0.06, 0.64, C, 0x8a7a62)
    void H
  },
  escalier(o) {
    // Volée droite qui disparaît dans le plafond : la cage est condamnée.
    const { A, C, H, part, rod } = o
    const n = 15, run = C - 0.5
    for (let k = 0; k < n; k++) {
      const y = ((k + 1) * 3.2) / n
      part(0, y / 2, -C / 2 + 0.3 + (k + 0.5) * (run / n), A, y, run / n + 0.01, k % 2 ? 0xa59b8a : 0x9a907f)
      part(0, y + 0.005, -C / 2 + 0.3 + (k + 0.5) * (run / n) - 0.02, A, 0.03, run / n + 0.03, 0x6b513a)
      if (k % 2 === 0) rod(A / 2 - 0.04, y, -C / 2 + 0.3 + (k + 0.5) * (run / n), A / 2 - 0.04, Math.min(3.15, y + 0.9), -C / 2 + 0.3 + (k + 0.5) * (run / n), 0.022, dark)
    }
    rod(A / 2 - 0.04, 1.1, -C / 2 + 0.3, A / 2 - 0.04, 3.15, -C / 2 + 0.3 + run * 0.66, 0.05, 0x6b513a)
    // Chevalet et planches clouées au pied de la volée.
    for (const y of [0.55, 1, 1.42]) part(0, y, -C / 2 + 0.16, A, 0.17, 0.035, pale)
    void H
  },
  plante(o) {
    const { part, pipe, rod, n } = o
    pipe(0, 0.2, 0, 0.36, 0.4, 0x7b4630)
    pipe(0, 0.395, 0, 0.31, 0.03, 0x2c2118)
    for (let k = 0; k < 9; k++) {
      const a = k * 2.39 + n, r = 0.1 + (k % 3) * 0.07, h = 0.8 + ((k * 7 + n) % 5) * 0.12
      rod(0, 0.4, 0, Math.sin(a) * r, h, Math.cos(a) * r, 0.012, 0x5d5a33)
      part(Math.sin(a) * r, h, Math.cos(a) * r, 0.13, 0.014, 0.22, [0x556b34, 0x6d7a3c, 0x8a7f45][k % 3], '', a, 0.5)
    }
  },
  lit(o) {
    const { A, C, H, part, pipe } = o
    part(0, 0.3, 0, A - 0.16, 0.5, C * 0.6, 0x9aa8a4)
    part(0, H - 0.08, -0.06, A, 0.12, C - 0.14, 0x3e6a68)
    part(0, H + 0.06, C * 0.36, A, 0.1, C * 0.26, 0x3e6a68, '', 0, 0, -0.32)
    part(0, H - 0.013, -0.1, A * 0.72, 0.014, C * 0.9, 0xeceee8)
    pipe(-A / 2 + 0.05, 1.1, C * 0.47, 0.03, 2.1, chrome, 'steel')
  },
  bureau(o) {
    const { A, C, H, part, lit, pipe, n } = o
    part(0, H - 0.015, 0, A, 0.03, C, 0xb9a88c)
    for (const c of [-1, 1]) part(0, H / 2, c * (C / 2 - 0.03), A - 0.06, H - 0.03, 0.03, 0x5b5f60)
    part(-A / 2 + 0.05, H * 0.6, 0, 0.02, H * 0.5, C - 0.08, 0x6b6f70)
    part(0.02, 0.36, C * 0.3, A - 0.2, 0.56, 0.38, 0x8b8f8e)
    for (const y of [0.2, 0.38, 0.55]) part(A / 2 - 0.07, y, C * 0.3, 0.02, 0.15, 0.34, 0x9da19f)
    part(-0.16, H + 0.24, -0.08, 0.03, 0.34, 0.56, dark)
    if (n % 4 === 0) lit(-0.143, H + 0.245, -0.08, 0.008, 0.3, 0.52, 0x48605a)
    part(-0.17, H + 0.04, -0.08, 0.14, 0.07, 0.16, dark)
    part(0.14, H + 0.01, -0.08, 0.14, 0.02, 0.42, 0x34383a)
    for (let k = 0; k < 3; k++) part(0.05 + k * 0.02, H + 0.006 + k * 0.004, 0.5 - k * 0.05, 0.21, 0.004, 0.297, 0xe9e6da, '', k * 0.3)
    // Fauteuil à roulettes, repoussé de biais.
    const a = A / 2 + 0.14
    part(a, 0.47, -0.1, 0.44, 0.07, 0.46, 0x2f3a42, '', 0.3)
    part(a + 0.2, 0.78, -0.16, 0.06, 0.5, 0.42, 0x2f3a42, '', 0.3)
    pipe(a, 0.25, -0.1, 0.06, 0.4, steel, 'steel')
    for (let k = 0; k < 3; k++) part(a, 0.06, -0.1, 0.5, 0.035, 0.04, steel, 'steel', k * 1.05)
  },
  classeurs(o) {
    const { A, C, H, part } = o
    const n = Math.round(C / 0.48)
    for (let k = 0; k < n; k++) {
      const c = C * ((k + 0.5) / n - 0.5)
      part(-0.02, H / 2, c, A - 0.04, H, C / n - 0.01, 0x7f8784, 'steel')
      for (let r = 0; r < 4; r++) {
        part(A / 2 - 0.02, 0.18 + r * 0.315, c, 0.02, 0.29, C / n - 0.05, 0x8f9794)
        part(A / 2, 0.25 + r * 0.315, c, 0.025, 0.02, 0.12, chrome, 'steel')
      }
    }
  },
  armoire(o) {
    const { A, C, H, part, rows } = o
    for (const c of [-1, 1]) part(0, H / 2, c * (C / 2 - 0.015), A, H, 0.03, white)
    part(-A / 2 + 0.02, H / 2, 0, 0.03, H, C, white)
    part(0, H - 0.02, 0, A, 0.04, C, white)
    part(0, 0.42, 0, A, 0.84, C - 0.02, 0xcfd6d2)
    rows(2, 0.9, 0.42, 0, A - 0.1, 'medical', 0.7)
    part(A / 2 + 0.01, 0.45, 0, 0.02, 0.7, 0.02, 0x66706c)
  },
  palettier(o) {
    const { A, C, H, part, rod, rand } = o
    const n = Math.max(1, Math.round(C / 2.7))
    for (let k = 0; k <= n; k++) {
      const c = C * (k / n - 0.5) * 0.985
      for (const a of [-1, 1]) part(a * (A / 2 - 0.05), H / 2, c, 0.09, H, 0.07, 0x2f5577, 'steel')
      for (const y of [0.4, 1.3, 2.1]) rod(-A / 2 + 0.05, y, c, A / 2 - 0.05, y + 0.45, c, 0.035, 0x2f5577)
    }
    for (const y of [1.16, 2.24]) for (const a of [-1, 1]) part(a * (A / 2 - 0.05), y, 0, 0.05, 0.11, C, 0xc4622a, 'steel')
    for (const y of [0, 1.21])
      for (let k = 0; k < n * 2; k++) {
        const c = C * ((k + 0.5) / (n * 2) - 0.5)
        if (rand() < 0.2) continue
        for (const a of [-0.4, 0, 0.4]) part(a * (A - 0.2), y + 0.045, c, 0.09, 0.09, 1.08, 0x8f6f49)
        for (let q = 0; q < 5; q++) part(0, y + 0.105, c - 0.46 + q * 0.23, A - 0.14, 0.022, 0.13, pale)
        const h = 0.26 + rand() * 0.5, t = rand()
        if (t < 0.55) {
          for (let q = 0; q < 4; q++) if (rand() < 0.85) part((q % 2 - 0.5) * 0.46, y + 0.12 + h / 2, c + (q < 2 ? -0.27 : 0.27), 0.43, h, 0.5, [0xa98a60, 0xb69769, 0x98794f][q % 3])
        } else if (t < 0.8) for (const s of [-0.26, 0.26]) o.pipe(0, y + 0.53, c + s, 0.48, 0.82, [0x2f5577, 0x7a3a2a, 0x59624f][Math.floor(rand() * 3)])
        else for (let q = 0; q < 4; q++) part(0, y + 0.18 + q * 0.12, c, 0.7, 0.115, 0.9, q % 2 ? 0xc9c2ae : 0xbdb59f)
      }
  },
  caisses(o) {
    const { A, C, H, part } = o
    for (let r = 0; r < 2; r++)
      for (const c of [-1, 1]) {
        if (r && c === (o.n % 2 ? 1 : -1)) continue
        const y = H * (r * 0.5 + 0.25)
        part(0, y, (c * C) / 4, A - 0.06, H / 2 - 0.02, C / 2 - 0.04, 0x94744c)
        for (const q of [-1, 1]) {
          part(A / 2 - 0.025, y + q * (H / 4 - 0.05), (c * C) / 4, 0.03, 0.08, C / 2 - 0.03, pale)
          part(A / 2 - 0.025, y, (c * C) / 4 + q * (C / 4 - 0.06), 0.032, H / 2 - 0.03, 0.08, pale)
        }
      }
  },
}
Object.assign(pieces, homeware)
const shade = (c, k) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k)

// Le pan de façade ouvert : `w` est sa largeur, `h` l'altitude de l'égout.
export function openRoom(root, b, room, w, h, yaw, tint, economy, city, lofts) {
  const { x, z, local, width, depth, fixtures, kind, y: lift = 0 } = room
  const use = programs[room.program],
    { accent, front } = use
  const [paint, tiles] = looks[use.id]
  const box = (u, y, d, W, H, D, color, key = '', turn = 0, tilt = 0, roll = 0) => {
    const p = local(u, d)
    b.box(p.x, lift + y, p.z, W, H, D, color, yaw + turn, tilt, roll, key)
  }
  const n = room.i * 31 + room.j
  let seed = 8117 + n * 977
  const rand = () => (seed = (Math.imul(seed, 48271) >>> 0) % 2147483647) / 2147483647

  // Étages au-dessus du plafond, à la teinte du bâtiment.
  const top = lift + 3.45
  if (lofts) loftFront(b, room, lofts, w, h, yaw, tint, city)
  else if (h > top + 0.05) b.wall(x, (h + top) / 2, z, w, h - top, yaw, tint, 'facade', Math.max(1, w / 7), Math.max(1, (h - top) / 6))
  // Soubassement : la dalle descend jusqu'au trottoir en pente.
  if (room.y !== undefined) {
    box(0, -0.75, 0.1, w, 1.5, 0.34, 0x8b8276, 'rough')
    box(0, -0.13, -0.3, 2.9, 0.26, 0.5, 0xa29a8c, 'rough')
  }
  const jamb = 1.36,
    base = looks[use.id][2] ?? shade(accent, 1)
  for (const s of [-1, 1]) {
    box((s * (w + 2 * jamb)) / 4, 1.73, 0, (w - 2 * jamb) / 2, 3.46, 0.22, front === 'porche' ? tint : paint, 'rough')
    if (front === 'porche') masonry(b, room, (s * (w + 2 * jamb)) / 4, lift + 1.73, -0.114, (w - 2 * jamb) / 2, 3.46, yaw, tint)
    box(s * jamb, 1.27, -0.12, 0.12, 2.54, 0.18, front === 'porche' ? 0x8f8676 : steel, front === 'porche' ? '' : 'steel')
    box(s * (width / 2 + 0.08), 1.61, depth / 2, 0.33, 3.25, depth, paint)
    // Soubassement peint, cimaise et plinthe ; au revers de la façade aussi.
    box(s * (width / 2 - 0.1), 0.55, depth / 2, 0.035, 1.1, depth, base)
    box(s * (width / 2 - 0.1), 1.12, depth / 2, 0.055, 0.045, depth, shade(base, 0.72))
    box(s * (width / 2 - 0.1), 0.06, depth / 2, 0.06, 0.12, depth, shade(base, 0.5))
    box(s * (width / 2 - 0.1), 3.14, depth / 2, 0.05, 0.07, depth, shade(paint, 0.86))
    box((s * (width / 2 + jamb)) / 2, 1.6, 0.125, width / 2 - jamb, 3.2, 0.03, paint)
    if (lofts && s === lofts.stair.side && width / 2 - 1.2 < 1.6) continue
    box(s * 1.45, 3.1, depth / 2, 0.19, 0.06, Math.min(2.4, depth * 0.35), 0xffe6af, 'lit')
    box(s * 1.45, 3.145, depth / 2, 0.25, 0.04, Math.min(2.5, depth * 0.37), 0x55595a)
  }
  box(0, 2.98, 0, 2 * jamb + 0.3, 0.96, 0.24, front === 'porche' ? paint : steel)
  const label = signOf(room, city)
  const colour = '#' + shade(accent, 0.72).toString(16).padStart(6, '0')
  const side = (w / 2 - jamb - 0.1)
  if (front === 'vitrine') {
    const board = Math.min(w - 0.3, 6.2)
    box(0, 3.02, -0.22, board, 0.74, 0.22, accent)
    box(0, 3.41, -0.25, board + 0.1, 0.05, 0.32, shade(accent, 0.6))
    const p = local(0, -0.345)
    sign(root, p.x, lift + 3.02, p.z, yaw, Math.min(4.6, board - 0.3), label, kind === 'medical' ? '+' : label[0], colour)
    for (const s of [-1, 1]) {
      if (side < 0.7) continue
      const u = s * (jamb + 0.1 + side / 2)
      box(u, 0.31, -0.15, side - 0.06, 0.62, 0.12, accent)
      for (const e of [-1, 1]) box(u + e * (side / 2 - 0.04), 1.6, -0.15, 0.07, 2, 0.13, shade(accent, 0.7))
      box(u, 0.65, -0.17, side, 0.06, 0.2, shade(accent, 0.7))
      box(u, 2.58, -0.15, side, 0.09, 0.14, shade(accent, 0.7))
      const shut = (n + s + 1) % 4 === 0
      box(u, 1.6, -0.125, side - 0.12, 1.86, 0.02, shut ? 0x77766c : 0x2f3d40)
      if (shut) for (let j = 0; j < 12; j++) box(u, 0.76 + j * 0.155, -0.14, side - 0.14, 0.025, 0.02, 0x54534c)
      else if (!economy) {
        // Étalage : une tablette et quelques produits derrière la vitre.
        box(u, 0.98, -0.145, side - 0.16, 0.025, 0.05, 0x8d7c60)
        for (let k = 0; k < Math.floor((side - 0.3) / 0.2); k++) if (rand() < 0.7) {
          const H = 0.1 + rand() * 0.24
          box(u - side / 2 + 0.24 + k * 0.2, 1 + H / 2, -0.143, 0.13, H, 0.04, [0xb99569, 0x9a4a38, 0x65777b, 0xc7bea4, 0x5d6b48][Math.floor(rand() * 5)])
        }
        box(u + (rand() - 0.5) * 0.2, 1.95, -0.141, 0.3, 0.42, 0.012, [0xd9cfae, 0xb3513a, 0x4f7478][n % 3], '', 0, 0, 0.04)
      }
    }
    if (['cafe', 'boulangerie', 'epicerie', 'friperie'].includes(use.id)) {
      // Banne inclinée à lambrequin.
      const span = Math.min(w - 0.3, 6)
      for (let k = 0; k < 10; k++) box(((k + 0.5) / 10 - 0.5) * span, 2.66, -0.66, span / 10 + 0.002, 0.03, 0.98, k % 2 ? 0xe2d9c2 : accent, '', 0, 0.2)
      for (let k = 0; k < 10; k++) box(((k + 0.5) / 10 - 0.5) * span, 2.47, -1.14, span / 10 + 0.002, 0.18, 0.02, k % 2 ? 0xe2d9c2 : accent)
    }
    // Enseigne en drapeau pour se repérer de profil.
    box(w / 2 - 0.22, 2.55, -0.5, 0.05, 0.5, 0.5, accent)
    box(w / 2 - 0.22, 2.83, -0.3, 0.03, 0.03, 0.62, dark)
  } else if (front === 'rideau') {
    box(0, 2.66, -0.16, 2 * jamb + 0.1, 0.34, 0.3, 0x6c6e69, 'steel')
    for (let j = 0; j < 4; j++) box(0, 2.53 + j * 0.08, -0.315, 2 * jamb, 0.05, 0.02, 0x868881, 'steel')
    for (const s of [-1, 1]) {
      box(s * (jamb + 0.03), 1.25, -0.22, 0.1, 2.5, 0.08, 0xc79a35)
      if (side < 0.9) continue
      const u = s * (jamb + 0.12 + side / 2)
      box(u, 2.35, -0.13, side - 0.3, 0.7, 0.03, 0x2f3d40)
      for (let k = 0; k <= 3; k++) box(u + (k / 3 - 0.5) * (side - 0.3), 2.35, -0.145, 0.035, 0.72, 0.035, steel, 'steel')
      box(u, 0.45, -0.125, side, 0.9, 0.04, shade(paint, 0.62), 'rough')
    }
    const p = local(0, -0.16)
    sign(root, p.x, lift + 3.14, p.z, yaw, Math.min(3.6, w - 0.5), label, label[0], colour)
  } else {
    // Entrée d'immeuble : moulures, marquise, platine d'interphone.
    box(0, 2.58, -0.5, 2 * jamb + 0.5, 0.09, 0.9, shade(accent, 0.8))
    for (const s of [-1, 1]) {
      box(s * (jamb + 0.05), 2.35, -0.35, 0.04, 0.5, 0.04, dark, '', 0, 0.7)
      if (side < 0.9) continue
      const u = s * (jamb + 0.12 + side / 2), ww = Math.min(1.25, side - 0.3)
      box(u, 1.72, -0.13, ww, 1.5, 0.03, 0x33454b)
      for (const e of [-1, 0, 1]) box(u + e * (ww / 2), 1.72, -0.15, 0.06, 1.56, 0.05, 0xd9d3c4)
      for (const y of [0.95, 1.95, 2.5]) box(u, y, -0.15, ww + 0.1, 0.06, 0.06, 0xd9d3c4)
      box(u, 0.9, -0.2, ww + 0.24, 0.07, 0.2, 0xb8ae9c)
      if ((n + s) % 3 === 0) for (const y of [1.3, 1.62, 2.1]) box(u, y, -0.19, ww + 0.3, 0.16, 0.03, pale, '', 0, 0, (y - 1.6) * 0.12)
    }
    box(jamb + 0.13, 1.45, -0.13, 0.13, 0.3, 0.03, chrome, 'steel')
    for (let k = 0; k < 6; k++) box(jamb + 0.105 + (k % 2) * 0.05, 1.36 + (k >> 1) * 0.07, -0.15, 0.026, 0.026, 0.01, 0x4d4a42)
    const p = local(0, -0.14)
    sign(root, p.x, lift + 2.98, p.z, yaw, Math.min(2.9, w - 0.4), label, String(2 + (n % 96)), colour)
  }
  // Sol, plafond, fond.
  const floor = (u, start, W, run, color) => {
    const corners = [[u - W / 2, start], [u + W / 2, start], [u + W / 2, start + run], [u - W / 2, start + run]].map(([a, d]) => {
      const p = local(a, d)
      return [p.x, lift + 0.07, p.z]
    })
    b.quad(corners, color, 'tile', W / 4, run / 4, (u - W / 2) / 4, start / 4)
  }
  floor(0, 0, width, depth, tiles)
  box(0, 0.034, 0, 2 * jamb, 0.068, 0.107, 0x69716a, 'steel')
  if (lofts) {
    // Trémie de l'escalier : le plafond s'ouvre à ses cotes exactes.
    const { stair: t } = lofts, cut = t.u - t.side * (t.hw + 0.03), far = (-t.side * width) / 2
    box((cut + far) / 2, 3.33, depth / 2, Math.abs(cut - far), 0.27, depth, 0xc9c6bb)
    box(t.u, 3.33, t.from / 2, 2 * t.hw + 0.14, 0.27, t.from, 0xc9c6bb)
    box(t.u, 3.33, (t.to + depth) / 2, 2 * t.hw + 0.14, 0.27, depth - t.to, 0xc9c6bb)
  } else box(0, 3.33, depth / 2, width, 0.27, depth, 0xc9c6bb)
  // Masse du plancher haut : sans elle, le soleil rasant filtre par l'angle.
  const mass = Math.min(1.6, h - top - 0.15)
  if (!lofts && mass > 0.1) box(0, 3.45 + mass / 2, depth / 2 + 0.1, width + 0.15, mass, depth, 0x6b665e)
  if (room.rear) rearShop(root, room, (u, y, d, W, H, D, color, key) => box(u, y, d, W, H, D, color, key), floor, accent, yaw, economy, tongues[city])
  else {
    box(0, 1.6, depth + 0.13, width + 0.4, 3.2, 0.44, paint)
    for (const s of [-1, 1]) {
      const run = width / 2 - 0.55
      box(s * (0.55 + run / 2), 0.55, depth - 0.1, run, 1.1, 0.035, base)
      box(s * (0.55 + run / 2), 1.12, depth - 0.1, run, 0.045, 0.055, shade(base, 0.72))
    }
    // Un cadre, une affiche ou un tableau de service par pièce.
    const side = n % 2 ? 1 : -1
    box(side * 1.05, 1.9, depth - 0.11, 0.56, 0.74, 0.03, 0x3a3128)
    box(side * 1.05, 1.9, depth - 0.13, 0.48, 0.66, 0.02, [0x9db0a8, 0xc9a76a, 0xa3553e, 0xd8d0ba][n % 4])
    box(side * 1.05, 1.82 + (n % 3) * 0.06, depth - 0.143, 0.48, 0.16, 0.012, [0x46625c, 0x6b4a2e, 0xe0d3b4, 0x8a3a2c][n % 4])
    // Porte de service condamnée, compteur et affichage au fond.
    box(0, 1.03, depth - 0.11, 0.9, 2.06, 0.05, shade(accent, 0.8))
    box(0, 1.06, depth - 0.1, 1.04, 2.14, 0.03, shade(paint, 0.6))
    box(0.34, 1, depth - 0.15, 0.03, 0.03, 0.06, chrome, 'steel')
    for (const y of [0.8, 1.35]) box(0, y, depth - 0.16, 1.3, 0.14, 0.03, pale, '', 0, 0, y - 1.1)
  }
  if (!economy) {
    // Désordre du départ : papiers, éclats et une trace de pas au sol.
    for (let k = 0; k < 9; k++) box((rand() - 0.5) * (width - 1), 0.075, 0.6 + rand() * (depth - 1.2), 0.21, 0.003, 0.297, k % 3 ? 0xe2ddca : 0xb9a06a, '', rand() * 3)
  }
  outfit({ b, local, base: lift + 0.07, yaw, fixtures, kind, accent, n, rand, economy, skip: lofts && stairless })
}
const stairless = new Set(['escalier'])
// Pose chaque meuble d'un plan. `base` est l'altitude du sol fini ; un étage
// passe le sien, avec ses cotes ramenées à la pièce.
export function outfit({ b, local, base, yaw, fixtures, kind, accent, n, rand, economy, skip }) {
  const box = (u, y, d, W, H, D, color, key = '', turn = 0, tilt = 0, roll = 0) => {
    const p = local(u, d)
    b.box(p.x, y, p.z, W, H, D, color, yaw + turn, tilt, roll, key)
  }
  for (const [u, d, A0, C, H, name, way] of fixtures) {
    const dir = way ?? (-Math.sign(u) || 1)
    const at = (a, c) => local(u + dir * a, d + c)
    const neighbour = fixtures.find((f) => f[5] === 'table' && Math.abs(f[0] - u) < 0.1 && Math.abs(f[1] - d) < 1)
    const o = {
      A: A0, C, H, n: n + Math.round(d * 7), kind, accent, rand, shade,
      toward: neighbour ? Math.sign(d - neighbour[1]) : 1,
      // La tôle nervurée ne convient qu'aux pièces fines ; un panneau reste lisse.
      part: (a, y, c, W, hh, D, color, key = '', turn = 0, tilt = 0, roll = 0) => box(u + dir * a, base + y, d + c, W, hh, D, color, key === 'steel' && [W, hh, D].filter((v) => v > 0.2).length > 1 ? '' : key, turn * dir, roll, tilt * dir),
      lit: (a, y, c, W, hh, D, color) => box(u + dir * a, base + y, d + c, W, hh, D, color, 'lit'),
      pipe(a, y, c, W, hh, color, key = '') {
        const p = at(a, c)
        b.pipe(p.x, base + y, p.z, W, hh, color, key)
      },
      rod(a, y, c, a2, y2, c2, t, color) {
        const p = at(a, c), q = at(a2, c2)
        b.beam(p.x, base + y, p.z, q.x, base + y2, q.z, t, color, t, '', true)
      },
      crisp(a, y, c, W, hh, D, color, turn = 0) {
        const p = at(a, c)
        b.crisp(p.x, base + y, p.z, W, hh, D, color, yaw + turn)
      },
      disc(a, y, c, size, t, color) {
        const p = at(a - t / 2, c), q = at(a + t / 2, c)
        b.beam(p.x, base + y, p.z, q.x, base + y, q.z, size, color, size, '', true)
      },
      // Jante ou pneu vertical dans le plan (c, y) ; `flat` le tourne face au rayon.
      ring(a, y, c, r, t, color, flat = false) {
        const k = economy ? 10 : 18
        for (let i = 0; i < k; i++) {
          const f = (i * 2 * Math.PI) / k, e = ((i + 1.08) * 2 * Math.PI) / k
          const p = flat ? [a + Math.cos(f) * r, y + Math.sin(f) * r, c] : [a, y + Math.sin(f) * r, c + Math.cos(f) * r]
          const q = flat ? [a + Math.cos(e) * r, y + Math.sin(e) * r, c] : [a, y + Math.sin(e) * r, c + Math.cos(e) * r]
          o.rod(...p, ...q, t, color)
        }
      },
      rows(count, y0, gap, a, deep, goods, fill = 0.74, bare = false) {
        for (let r = 0; r < count; r++) {
          const y = y0 + r * gap
          o.part(a, y, 0, deep, 0.025, C - 0.05, bare ? 0x5d4330 : 0xb4b3a8, bare ? '' : 'steel')
          if (!bare) o.part(a + deep / 2, y, 0, 0.012, 0.045, C - 0.05, r % 2 ? 0xd8d3c2 : 0xc9b36a)
          const put = {
            box: (uu, yy, v, W, hh, D, color) => o.part(a + v, yy, uu, D, hh, W, color),
            crisp(uu, yy, v, W, hh, D, color) {
              const p = at(a + v, uu)
              b.crisp(p.x, base + yy, p.z, D, hh, W, color, yaw)
            },
            pipe: (uu, yy, v, W, hh, color) => o.pipe(a + v, yy, uu, W, hh, color),
          }
          stockShelf(put, { run: C - 0.14, room: gap - 0.05, y: y + 0.013, v: deep * 0.12, kind: goods, rand, fill: economy ? fill * 0.5 : fill })
        }
      },
    }
    if (!skip?.has(name)) pieces[name]?.(o)
  }
}
export const drawn = Object.keys(pieces)
export const exitSign = (city) => exits[tongues[city] ?? 0]
