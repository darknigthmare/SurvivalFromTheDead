// Noms courts des accessoires, partagés par l'armurerie, le sol et l'établi.
export const partGroups = ['Optique', 'Bouche', 'Alimentation', 'Crosse', 'Finition', 'Poignée', 'Équipement', 'Montage', 'Canon']
const names = [
  ['Point rouge', 'Prisme', 'Anneau', 'Lunette 2,4×', 'Reflex 1,16×', 'Lunette 4×', 'Lunette 6×', 'Hausse et guidon'],
  ['Standard', 'Silencieux', 'Frein de bouche', 'Cache-flamme', 'Silencieux court', 'Compensateur', 'Embout serré'],
  ['Standard', 'Chargeur court', 'Chargeur étendu', 'Chargeur à prise rapide', 'Chargeur polymère'],
  ['Standard', 'Crosse à appui', 'Crosse légère', 'Crosse à busc réglable', 'Crosse pleine', 'Crosse à amortisseur'],
  ['Série', 'Pinède', 'Schiste', 'Glacier', 'Sable', 'Anthracite', 'Oxyde'],
  ['Standard', 'Poignée verticale', 'Poignée inclinée', 'Butée', 'Bipied', 'Sangle tissée', 'Manchon'],
  ['Lampe de service', 'Laser rouge', 'Laser vert', 'Lampe large', 'Lampe longue', 'Laser et lampe', 'Laser latéral'],
  ['Standard', 'Pontet haut', 'Verrou rapide', 'Double bride', 'Montage monobloc'],
  ['Standard', 'Canon court', 'Canon long', 'Canon cannelé', 'Canon lourd'],
]
export const partName = ([slot, value]) => names[slot]?.[value] ?? 'Accessoire'
