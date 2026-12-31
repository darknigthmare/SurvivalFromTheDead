import { accountFor } from './online.mjs'
import { labels, describe } from './scavenger-raid.mjs'
import { price, projects } from './outpost.mjs'

const value = new URLSearchParams(location.hash.slice(1)).get('cle')
export const accessKey = /^[a-f0-9]{48}$/.test(value) ? value : null

export async function showPost(node) {
  if (!node || !accessKey) return
  try {
    let token
    try {
      token = accountFor(
        (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/escouade',
        window.localStorage,
      )
    } catch {}
    const response = await fetch('/poste', {
      headers: { authorization: 'Bearer ' + accessKey, ...(token ? { 'X-Massilia-Profile': token } : {}) },
      redirect: 'error',
      cache: 'no-store',
    })
    if (!response.ok) throw Error()
    const { base, resume, restored, items } = await response.json()
    if (!node.isConnected) return
    if (!['stock', 'watches', 'gate', 'lab', 'mill', 'runs'].every((k) => Number.isSafeInteger(base[k])))
      throw Error()
    const projectsHtml = Object.entries(projects)
      .map(([id, [label, info]]) => {
        const max = base[id] >= 3
        const cost = price(base, id)
        return `<option value="${id}" ${max || cost > base.stock ? 'disabled' : ''}>${label} · ${max ? 'Max.' : cost + ' matériaux'}</option>`
      })
      .join('')
    node.innerHTML = `<div class="post-summary"><span>Poste Nord</span><strong>${base.stock} matériaux</strong></div>
      <div class="post-levels">${Object.entries(projects)
        .map(([k, [name]]) => `<span>${name} <b>${base[k]} / 3</b></span>`)
        .join('')}</div>
      ${restored ? '<small>Copie de secours restaurée</small>' : ''}
      ${
        resume
          ? '<p>Relais en cours. Rejoignez dans le même ordre pour retrouver vos places.</p>'
          : `<label class="row">Votre vote<select id="postVote"><option value="">Conserver le stock</option>${projectsHtml}</select></label>
       <small id="voteHint"></small>`
      }`
    if (!resume && items && token) {
      const label = document.createElement('label')
      label.className = 'row'
      label.textContent = 'Destination du butin'
      const choices = document.createElement('select')
      choices.id = 'locker'
      choices.add(new Option('Réserve solo du navigateur', ''))
      choices.add(new Option('Casier de l’hôte · Déposer', 'deposit'))
      for (const [item, name] of Object.entries(labels))
        if (Number.isSafeInteger(items[item]) && items[item] > 0)
          choices.add(
            new Option(
              'Casier + emporter ' +
                name.toLowerCase() +
                ' ×' +
                Math.min(items[item], item === 'ammo' ? 30 : item === 'parts' ? 3 : 1),
              item,
            ),
          )
      const info = document.createElement('small')
      info.textContent =
        'Casier de cet hôte · ' + describe({ items }) + '. Un lot retiré est exposé dès le départ.'
      label.append(choices)
      node.append(label, info)
    }
    const select = node.querySelector('#postVote')
    if (select) {
      const update = () =>
        (node.querySelector('#voteHint').textContent =
          projects[select.value]?.[1] ??
          'La majorité décide. Approchez de la radio au nord-est du quai pour défendre le poste pendant 22 s.')
      select.onchange = update
      update()
    }
  } catch {
    node.textContent = 'Invitation expirée ou poste indisponible. Demandez le dernier lien à l’hôte.'
  }
}
