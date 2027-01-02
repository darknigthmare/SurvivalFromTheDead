// Mobilier des étages, en cotes courantes et sans marque. Repère commun aux
// meubles : a s'éloigne du mur, y monte, c longe le mur.
const wood = [0x7a5638, 0x9b7650, 0x5a3f2c, 0xb08d63], chrome = 0xa9adab, white = 0xe2e1da, dark = 0x26292a
const fabric = [0x5f6f74, 0x8a4f3d, 0x6b7350, 0x8d7f6a, 0x47566b, 0xa58a5f]
const spines = [0x7c2f2a, 0x2f4b62, 0xc9b98f, 0x46603f, 0x31302f, 0xb06a32, 0xd8d3c4, 0x5a3b5c]
export const homeware = {
  canape(o) {
    const { A, C, H, part, n } = o
    const t = fabric[n % 6], deep = o.shade(t, 0.82), arm = 0.17
    part(0.02, 0.2, 0, A - 0.08, 0.22, C - 0.06, deep)
    part(-A / 2 + 0.11, 0.52, 0, 0.2, 0.62, C - 0.04, t, '', 0, 0, 0.1)
    for (const s of [-1, 1]) part(0.02, 0.35, s * (C / 2 - arm / 2), A - 0.1, 0.46, arm, t)
    const seats = Math.max(2, Math.round((C - 2 * arm) / 0.72)), w = (C - 2 * arm) / seats
    for (let k = 0; k < seats; k++) {
      const c = -C / 2 + arm + (k + 0.5) * w
      part(0.1, H - 0.07, c, A - 0.3, 0.15, w - 0.015, o.shade(t, 1.07))
      part(-A / 2 + 0.25, H + 0.19, c, 0.15, 0.4, w - 0.03, o.shade(t, 1.03), '', 0, 0, 0.16)
    }
    part(0.02, H + 0.14, C * 0.27, 0.12, 0.32, 0.36, spines[(n + 5) % 8], '', 0.2, 0, 0.5)
    for (const a of [-1, 1]) for (const c of [-1, 1]) part(a * (A / 2 - 0.1), 0.045, c * (C / 2 - 0.1), 0.05, 0.09, 0.05, wood[2])
  },
  'table-basse'(o) {
    const { A, C, H, part, pipe, n } = o, t = wood[n % 4]
    part(0, H - 0.018, 0, A, 0.036, C, t)
    part(0, 0.13, 0, A - 0.08, 0.02, C - 0.08, o.shade(t, 0.85))
    for (const a of [-1, 1]) for (const c of [-1, 1]) part(a * (A / 2 - 0.035), H / 2 - 0.02, c * (C / 2 - 0.035), 0.045, H - 0.04, 0.045, o.shade(t, 0.9))
    o.crisp(0.06, H + 0.012, -C * 0.24, 0.21, 0.02, 0.28, 0xcfc7b0, 0.3)
    pipe(-0.1, H + 0.048, C * 0.27, 0.078, 0.095, 0xb8b2a2)
  },
  tele(o) {
    const { A, C, H, part, n } = o, t = wood[(n + 2) % 4]
    part(0, 0.28, 0, A, H - 0.1, C, t)
    for (const s of [-1, 0, 1]) part(A / 2 + 0.006, 0.28, (s * C) / 3, 0.014, H - 0.16, C / 3 - 0.014, o.shade(t, 1.1))
    for (const s of [-1, 0, 1]) part(A / 2 + 0.022, 0.39, (s * C) / 3, 0.02, 0.016, 0.1, chrome, 'steel')
    for (const c of [-1, 1]) part(0, 0.04, c * (C / 2 - 0.08), A - 0.08, 0.08, 0.04, dark)
    // Téléviseur de 43 pouces : 96 × 56 cm, sur son pied.
    part(-0.03, H + 0.34, 0, 0.045, 0.56, 0.96, 0x17191a)
    part(-0.005, H + 0.345, 0, 0.006, 0.52, 0.93, 0x2b3436)
    part(-0.03, H + 0.03, 0, 0.05, 0.09, 0.1, 0x17191a)
    part(-0.02, H - 0.012, 0, 0.2, 0.016, 0.42, 0x17191a)
  },
  bibliotheque(o) {
    const { A, C, H, part, rand, n } = o, t = wood[(n + 1) % 4]
    part(-A / 2 + 0.01, H / 2, 0, 0.014, H, C, o.shade(t, 0.8))
    for (const c of [-1, 1]) part(0, H / 2, c * (C / 2 - 0.011), A, H, 0.022, t)
    for (let r = 0; r <= 5; r++) {
      const y = 0.06 + (r * (H - 0.08)) / 5
      part(0, y, 0, A, 0.022, C - 0.04, t)
      if (r === 5) break
      for (let c = -C / 2 + 0.05; c < C / 2 - 0.09; ) {
        if (rand() < 0.08) { c += 0.1; continue }
        const w = 0.022 + rand() * 0.03, h = 0.19 + rand() * 0.09
        o.crisp(-0.02, y + 0.012 + h / 2, c + w / 2, 0.17 + rand() * 0.05, h, w - 0.002, spines[Math.floor(rand() * 8)])
        c += w
      }
    }
  },
  cuisine(o) {
    const { A, C, H, part, pipe, rod, disc, n } = o
    const front = [0xd8d5c8, 0x7f9189, 0xc4b08c][n % 3], units = Math.max(2, Math.round(C / 0.6)), w = C / units
    part(-0.02, 0.08, 0, A - 0.12, 0.16, C, dark)
    part(-0.02, (H + 0.1) / 2, 0, A - 0.06, H - 0.16, C, o.shade(front, 0.85))
    part(0, H - 0.018, 0, A, 0.036, C, 0x5f564a)
    part(-A / 2 + 0.008, H + 0.27, 0, 0.014, 0.52, C, 0xdfe3dc)
    for (let k = 1; k < 4; k++) part(-A / 2 + 0.017, H + k * 0.13, 0, 0.004, 0.006, C, 0xb5bab2)
    const oven = units - 1
    for (let k = 0; k < units; k++) {
      const c = -C / 2 + (k + 0.5) * w
      if (k === oven) {
        part(A / 2 - 0.02, 0.5, c, 0.03, 0.56, w - 0.02, 0x202324)
        part(A / 2 + 0.018, 0.74, c, 0.02, 0.02, w - 0.14, chrome, 'steel')
        for (let q = 0; q < 4; q++) disc(A / 2, 0.83, c + (q - 1.5) * 0.11, 0.036, 0.03, 0xc9ccc8)
        part(0, H + 0.004, c, 0.5, 0.01, w - 0.05, 0x151718)
        for (const a of [-0.12, 0.12]) for (const q of [-0.13, 0.13]) pipe(a, H + 0.016, c + q, 0.16, 0.014, 0x3a3d3e)
        // Une casserole oubliée, son manche vers le mur.
        pipe(0.12, H + 0.085, c + 0.13, 0.2, 0.12, chrome, 'steel')
        rod(0.04, H + 0.12, c + 0.13, -0.15, H + 0.13, c + 0.07, 0.02, dark)
      } else {
        part(A / 2 - 0.02, 0.42, c, 0.022, 0.5, w - 0.012, front)
        part(A / 2 - 0.02, 0.765, c, 0.022, 0.16, w - 0.012, front)
        for (const y of [0.64, 0.77]) part(A / 2, y, c, 0.02, 0.014, 0.13, chrome, 'steel')
      }
      if (k !== oven) {
        part(-A / 2 + 0.17, 1.78, c, 0.33, 0.68, w - 0.01, front)
        part(-A / 2 + 0.35, 1.5, c + w * 0.34, 0.02, 0.12, 0.014, chrome, 'steel')
      } else part(-A / 2 + 0.2, 1.62, c, 0.4, 0.1, w - 0.02, 0xb9bcb8, 'steel')
    }
    // Évier inox en creux, égouttoir et mitigeur.
    const c = -C / 2 + w * 0.6
    part(0.01, H + 0.003, c, 0.42, 0.012, 0.62, chrome, 'steel')
    part(0.01, H + 0.011, c - 0.1, 0.33, 0.006, 0.34, 0x4d5355)
    pipe(-0.21, H + 0.13, c - 0.1, 0.03, 0.25, chrome, 'steel')
    rod(-0.21, H + 0.25, c - 0.1, -0.03, H + 0.22, c - 0.1, 0.022, chrome)
  },
  frigo(o) {
    const { A, C, H, part } = o
    part(-0.02, H / 2 + 0.02, 0, A - 0.06, H - 0.04, C, white)
    part(A / 2 - 0.02, 0.44, 0, 0.05, 0.74, C - 0.01, 0xeceae3)
    part(A / 2 - 0.02, 0.83 + (H - 0.84) / 2, 0, 0.05, H - 0.86, C - 0.01, 0xeceae3)
    for (const y of [0.7, 1.05]) part(A / 2 + 0.02, y, C / 2 - 0.07, 0.025, 0.24, 0.022, chrome, 'steel')
    for (let k = 0; k < 4; k++) o.crisp(A / 2 + 0.008, 1.28 + (k % 2) * 0.16, -0.16 + k * 0.1, 0.004, 0.12, 0.085, [0xe0c56a, 0xc9d8d4, 0xb85a42, 0xf0ece0][k])
  },
  'lit-double'(o) {
    const { A, C, H, part, n } = o, t = wood[n % 4], cover = fabric[(n + 3) % 6]
    part(-A / 2 + 0.03, 0.5, 0, 0.05, 0.98, C, t)
    part(0.02, 0.22, 0, A - 0.08, 0.16, C - 0.02, o.shade(t, 0.9))
    part(0.02, H - 0.12, 0, A - 0.1, 0.22, C - 0.06, 0xe5e1d6)
    // Couette rejetée d'un côté : le lit a été quitté vite.
    part(0.3, H + 0.02, -0.02, A - 0.72, 0.09, C + 0.02, cover)
    part(-0.28, H + 0.06, C * 0.16, 0.34, 0.1, C * 0.66, o.shade(cover, 1.14), '', 0.12, 0, 0.12)
    for (const s of [-1, 1]) {
      part(-A / 2 + 0.3, H + 0.06, s * C * 0.24, 0.42, 0.13, C * 0.42, 0xf0ede4, '', s * 0.06, 0, -0.1)
      part(0.3, H - 0.16, s * (C / 2 + 0.006), A - 0.76, 0.28, 0.02, cover)
    }
    for (const a of [-1, 1]) for (const c of [-1, 1]) part(a * (A / 2 - 0.08), 0.07, c * (C / 2 - 0.06), 0.06, 0.14, 0.06, t)
  },
  chevet(o) {
    const { A, C, H, part, pipe, rod, lit, n } = o, t = wood[n % 4]
    part(0, H / 2 + 0.04, 0, A - 0.02, H - 0.08, C, t)
    part(0, H - 0.01, 0, A, 0.024, C + 0.02, o.shade(t, 1.12))
    for (const y of [0.17, 0.37]) {
      part(A / 2 - 0.006, y, 0, 0.016, 0.17, C - 0.03, o.shade(t, 1.08))
      pipe(A / 2 + 0.01, y, 0, 0.024, 0.024, chrome)
    }
    pipe(-0.1, H + 0.02, 0.09, 0.12, 0.03, 0x6b5a48)
    rod(-0.1, H, 0.09, -0.1, H + 0.2, 0.09, 0.02, chrome)
    pipe(-0.1, H + 0.27, 0.09, 0.2, 0.15, 0xe6d6b4)
    lit(-0.1, H + 0.2, 0.09, 0.07, 0.03, 0.07, 0xffe2ad)
  },
  penderie(o) {
    const { A, C, H, part, rod, rand, n } = o, t = wood[(n + 3) % 4]
    part(-A / 2 + 0.012, H / 2, 0, 0.02, H, C, o.shade(t, 0.8))
    for (const c of [-1, 1]) part(0, H / 2, c * (C / 2 - 0.012), A, H, 0.024, t)
    for (const y of [0.07, 1.68, H - 0.012]) part(0, y, 0, A, 0.024, C - 0.03, t)
    rod(0, 1.58, -C / 2 + 0.03, 0, 1.58, C / 2 - 0.03, 0.028, chrome)
    // Une porte coulissante ouverte laisse voir ce qui pend encore.
    part(A / 2 - 0.03, H / 2, -C / 4, 0.024, H - 0.1, C / 2 + 0.03, o.shade(t, 1.1))
    for (let c = 0.06; c < C / 2 - 0.07; c += 0.055) {
      if (rand() < 0.25) continue
      const long = 0.62 + rand() * 0.45
      part(0, 1.55 - long / 2, c, 0.42, long, 0.036, fabric[Math.floor(rand() * 6)])
    }
    for (let k = 0; k < 3; k++) part(0.03, 1.77, -C * 0.3 + k * C * 0.3, 0.38, 0.16, C * 0.24, [0x8a7a62, 0xa98a60, 0x6a6f70][k])
    for (const c of [0.14, 0.3, 0.44]) part(0.08, 0.13, c, 0.27, 0.09, 0.1, c > 0.2 ? 0x2c2522 : 0x6a452c)
  },
  baignoire(o) {
    const { A, C, H, part, pipe, rod } = o
    part(A / 2 - 0.02, H / 2, 0, 0.04, H, C, white)
    part(-A / 2 + 0.02, H / 2, 0, 0.04, H, C, white)
    for (const s of [-1, 1]) part(0, H / 2, s * (C / 2 - 0.03), A, H, 0.06, white)
    for (const s of [-1, 1]) part(s * (A / 2 - 0.045), H - 0.012, 0, 0.09, 0.03, C, 0xf0efe9)
    for (const s of [-1, 1]) part(0, H - 0.012, s * (C / 2 - 0.05), A, 0.03, 0.1, 0xf0efe9)
    part(0, 0.17, 0, A - 0.08, 0.04, C - 0.1, 0xd5d3c9)
    for (const s of [-1, 1]) part(0, 0.34, s * (C / 2 - 0.13), A - 0.1, 0.4, 0.04, 0xdfddd4, '', 0, s * 0.3)
    rod(0, 0.66, C / 2 - 0.02, 0, 0.66, C / 2 - 0.16, 0.035, chrome)
    for (const a of [-0.1, 0.1]) pipe(a, 0.67, C / 2 - 0.06, 0.045, 0.05, chrome, 'steel')
    // Barre et rideau tiré au tiers.
    rod(A / 2 - 0.02, 2, -C / 2, A / 2 - 0.02, 2, C / 2, 0.022, chrome)
    for (let k = 0; k < 8; k++) part(A / 2 - 0.02 + (k % 2 ? 0.018 : -0.018), 1.24, -C / 2 + 0.05 + k * 0.065, 0.012, 1.5, 0.07, 0xc5d2cf, '', k % 2 ? 0.5 : -0.5)
  },
  lavabo(o) {
    const { A, C, H, part, pipe, rod } = o
    pipe(-0.04, H * 0.42, 0, 0.17, H * 0.84, white)
    part(0, H - 0.06, 0, A, 0.12, C, white)
    part(0.03, H + 0.003, 0, A - 0.14, 0.008, C - 0.14, 0xb7bbb6)
    pipe(-A / 2 + 0.06, H + 0.06, 0, 0.036, 0.12, chrome, 'steel')
    rod(-A / 2 + 0.06, H + 0.11, 0, 0.02, H + 0.09, 0, 0.024, chrome)
    // Armoire de toilette à miroir et sa tablette.
    part(-A / 2 + 0.07, 1.62, 0, 0.13, 0.62, C - 0.04, 0xd8d8d2)
    part(-A / 2 + 0.14, 1.62, 0, 0.01, 0.58, C - 0.08, 0x9fb0b3, 'steel')
    part(-A / 2 + 0.07, 1.22, 0, 0.12, 0.014, C - 0.06, 0xbfc9c8)
    pipe(-A / 2 + 0.07, 1.285, 0.14, 0.07, 0.11, 0x6f97a0)
  },
  'grande-table'(o) {
    const { A, C, H, part, rand, lit } = o
    part(0, H - 0.02, 0, A, 0.04, C, 0x7b5d42)
    for (const s of [-1, 1]) {
      part(0, H / 2, s * C * 0.34, 0.08, H - 0.06, 0.08, 0x3a3d3e, 'steel')
      part(0, 0.02, s * C * 0.34, A * 0.7, 0.04, 0.08, 0x3a3d3e, 'steel')
    }
    for (let k = 0; k < 6; k++) o.crisp((k % 2 ? 1 : -1) * (0.26 + rand() * 0.06), H + 0.004 + k * 0.0006, (Math.floor(k / 2) - 1) * C * 0.29, 0.297, 0.005, 0.21, k % 3 ? 0xefece0 : 0xd6c89a, rand() - 0.5)
    part(0, H + 0.035, 0.05, 0.16, 0.06, 0.2, 0x24282a)
    lit(0.02, H + 0.067, 0.05, 0.05, 0.004, 0.08, 0x6b8d80)
  },
}
