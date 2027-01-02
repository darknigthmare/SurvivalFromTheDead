import { tint } from './models-geometry.mjs'
import { metal, nylon } from './models-surface.mjs'

// Cloueur d'atelier : carter d'outil sur batterie, nez de frappe, chargeur de
// pointes oblique. Forme originale, aux cotes de la main droite commune.
const shellTone = 0xb07a2a,
  dark = 0x24282a,
  steel = 0x9aa0a0,
  rubber = 0x1b1d1e
export function nailer(g, slide, action, c, z, inspect) {
  const body = c ?? shellTone
  g.tile = metal
  // Carter moteur, capot arrière et bride de nez.
  g.tube(body, [0, 0.004, 0.13], [0, 0.004, z + 0.13], 0.037, 26, 0.034)
  g.tube(dark, [0, 0.004, 0.152], [0, 0.004, 0.13], 0.03, 26, 0.0372)
  g.rail(body, 0, -0.024, 0.05, 0.056, 0.05, 0.15, 0.012)
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.rail(rubber, s * 0.0355, 0.004, 0.112 - i * 0.011, 0.004, 0.026, 0.0045, 0.001)
  g.tile = metal
  g.tube(steel, [0, 0.004, z + 0.13], [0, 0.004, z + 0.11], 0.031, 24, 0.022)
  action.tube(tint(steel, 0.8), [0, 0.006, z + 0.115], [0, 0.006, z + 0.012], 0.0145, 18)
  action.tube(steel, [0, 0.006, z + 0.03], [0, 0.006, z], 0.0105, 16)
  g.tube(0x080909, [0, 0.006, z + 0.004], [0, 0.006, z - 0.0005], 0.0062, 14)
  // Palpeur de sécurité le long du nez.
  g.tube(steel, [0.019, 0.02, z + 0.13], [0.019, 0.02, z + 0.035], 0.0032, 8)
  g.tube(steel, [0.019, 0.02, z + 0.035], [0.006, 0.013, z + 0.012], 0.0032, 8)
  // Chargeur : une barre inclinée du nez jusqu'au pied de la poignée.
  slide.tile = metal
  for (let i = 0; i < 16; i++) {
    const t = i / 15
    slide.rail(i % 2 ? 0x565c5e : 0x4a5052, 0, -0.03 - t * 0.118, z + 0.062 + t * 0.085, 0.017, 0.016, 0.03, 0.002)
  }
  for (let i = 0; i < 11; i++) slide.tube(0xb9a173, [0.0095, -0.04 - i * 0.0095, z + 0.062 + i * 0.0069], [0.0095, -0.04 - i * 0.0095, z + 0.088 + i * 0.0069], 0.0017, 6)
  slide.rail(dark, 0, -0.152, z + 0.152, 0.026, 0.014, 0.044, 0.003)
  // Poignée, gâchette, pontet et batterie.
  g.rail(body, 0, -0.098, 0.107, 0.05, 0.126, 0.06, 0.016)
  g.tile = nylon
  if (inspect) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) g.rail(rubber, s * 0.0245, -0.062 - i * 0.0115, 0.107, 0.004, 0.006, 0.047, 0.002)
  g.rail(dark, 0, -0.178, 0.1, 0.07, 0.022, 0.108, 0.007)
  g.rail(rubber, 0, -0.205, 0.098, 0.074, 0.036, 0.118, 0.009)
  g.rail(body, 0, -0.205, 0.0375, 0.05, 0.02, 0.003, 0.001)
  g.tile = metal
  g.rail(dark, 0, -0.092, 0.03, 0.013, 0.009, 0.1, 0.003)
  g.tube(0xa33a22, [0, -0.04, 0.058], [0, -0.07, 0.05], 0.0068, 12)
  for (const [y, zz] of [[0.02, 0.1], [-0.012, 0.02], [0.02, -0.02]]) for (const s of [-1, 1]) g.tube(steel, [s * 0.03, y, zz], [s * 0.036, y, zz], 0.0036, 8)
  // Point visé : une simple rainure sur le dessus.
  g.rail(dark, 0, 0.039, 0.045, 0.04, 0.02, 0.12, 0.004)
}
