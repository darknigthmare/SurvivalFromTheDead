import { terraces } from './terraces.mjs'
import { flights } from './flight-layout.mjs'
export function flightResult(f, d) {
  if (!f) return ''
  const name = f.kind === 'aid' ? 'Aster 07' : f.kind === 'civil' ? 'ML 218' : 'Cargo'
  const exit = !f.exit
    ? 'Vol interrompu'
    : f.exit === 'secours'
      ? 'Parachute de secours'
      : f.exit === 'rampe'
        ? 'Rampe arrière'
        : 'Porte ' + f.exit
  const log = ['Foyer initial · ' + f.infected[0]]
  if (f.pilot === 'relay') log.push('Vol 07 · Samia · Un chargeur de réserve')
  if (f.pilot === 'seal') log.push('Vol 07 · Lina · Deux antidotes')
  if (f.cockpit === 'guide') log.push('Tour · Guidage de voile')
  if (f.cockpit === 'medical') log.push('Clinique · Réservation médicale')
  if (d?.openedAt)
    log.push(
      'HALO · ' +
        (d.automatic ? 'Secours' : 'Ouverture manuelle') +
        ' à ' +
        Math.round(d.openedAt) +
        ' m · ' +
        d.elapsed.toFixed(1) +
        ' s de vol',
    )
  if (d?.landed && d.terrace) {
    const roof = terraces[d.terrace - 1]
    if (roof) log.push('Réception · T' + roof.id + ' ' + roof.name + ' · ' + roof.box.h + ' m')
  }
  if (f.kind !== 'cargo') {
    log.push((f.kind === 'aid' ? 'Blessés' : 'Passagers') + ' évacués · ' + f.saved + ' / 4')
    if (f.diverted) log.push('Changements de porte · ' + f.diverted)
    if (f.isolations)
      log.push('Ventilation · ' + f.isolations + ' poussée' + (f.isolations > 1 ? 's évitées' : ' évitée'))
    if (f.leak) log.push('Dépressurisation')
    if (f.fire) log.push(f.extinguished ? 'Incendie maîtrisé' : 'Feu à bord')
    if (f.kind === 'aid') {
      if (f.delivered == null || !f.supplies) log.push('Colis largués · ' + f.supplies + ' / 3')
      else log.push('Colis reçus au sol · ' + f.delivered + ' / ' + f.supplies + ' largués')
    }
  }
  return `<article class="recording"><small>Rapport de vol · ${flights[f.kind][0]} · ${f.exit === 'secours' ? Math.round(f.time) : Math.floor(f.time)} s</small>
   <h3>${name}  /  ${exit}</h3><p>${log.join(' &nbsp; / &nbsp; ')}</p></article>`
}
