// Réglage personnel du jeu. Client et hôte n'acceptent que ces trois valeurs.
export const altitudes = Object.freeze([75, 100, 135])
export const AUTO = altitudes[0]
export const rescueHeight = (value) => (altitudes.includes(value) ? value : AUTO)
