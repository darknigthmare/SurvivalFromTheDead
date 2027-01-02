// Ignore isolated shader compiles and avoid chasing alternate slow/fast frames.
// Adapt only the 3D framebuffer. A quality increase needs two good windows.
export class RenderBudget {
  samples = new Float32Array(60)
  count = 0
  recovery = 0
  // `ceiling` suit la densité de l'écran : une image fluide gagne en netteté.
  sample(scale, seconds, quality, ceiling = 1) {
    if (quality !== 'auto') {
      this.count = this.recovery = 0
      return scale
    }
    if (!Number.isFinite(seconds) || seconds <= 0) return scale
    this.samples[this.count++] = seconds
    if (this.count < this.samples.length) return scale
    this.count = 0
    const sorted = this.samples.sort()
    const typical = sorted[29],
      slow = sorted[53]
    if (typical > 1 / 40 || slow > 1 / 30) {
      this.recovery = 0
      return Math.max(0.5, scale - (typical > 0.04 ? 0.18 : 0.1))
    }
    this.recovery = typical < 1 / 54 && slow < 1 / 45 ? this.recovery + 1 : 0
    if (this.recovery < 2) return scale
    this.recovery = 0
    return Math.max(scale, Math.min(ceiling, scale + 0.06))
  }
}
