// Partition des phases. Chaque moment a sa nappe, faible et sans mélodie, et
// un signe d'entrée. Les sous-titres annoncent le même changement.
// Une ligne : forme, fréquence, gain, battement en hertz, panoramique.
export const score = {
  build: {
    caption: 'Rue · Un grondement monte',
    bed: [
      ['sine', 49, 0.03, 0.21, 0],
      ['bandpass', 210, 0.05, 0.13, -0.3],
    ],
    cue: [['sine', 49, 62, 0.07, 2.6, 0, 0]],
  },
  surge: {
    caption: 'Poussée · Pas nombreux dans plusieurs rues',
    bed: [
      ['triangle', 55, 0.05, 2.3, 0],
      ['bandpass', 330, 0.1, 4.6, 0.3],
      ['lowpass', 150, 0.22, 2.3, -0.3],
    ],
    cue: [
      ['triangle', 82, 41, 0.2, 1.5, 0, 0],
      ['lowpass', 700, 90, 0.34, 1.9, 0.12, 0.3],
    ],
  },
  relief: {
    caption: 'Accalmie · Les voix s’éloignent',
    bed: [['bandpass', 520, 0.035, 0.09, 0.25]],
    cue: [['sine', 196, 147, 0.045, 2.8, 0, 0]],
  },
}

// Une poussée annoncée reste audible un instant après la sortie des groupes.
const HOLD = { build: 1.2, surge: 9, relief: 2.5 }
export class Score {
  // Renvoie la phase qui commence, ou null si rien ne change.
  read(moment, time) {
    if (!moment) {
      this.now = null
      return null
    }
    if (moment === this.now) return null
    const first = !this.now
    // Le temps recule quand une autre partie commence.
    const early = !first && time >= this.since && time - this.since < HOLD[this.now]
    if (early && moment !== 'surge') return null
    this.now = moment
    this.since = time
    return first && moment === 'build' ? null : moment
  }
}
