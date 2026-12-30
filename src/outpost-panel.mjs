import { price, projects } from './outpost.mjs'

const value = new URLSearchParams(location.hash.slice(1)).get('cle')
export const accessKey = /^[a-f0-9]{48}$/.test(value) ? value : null

export async function showPost(node) {
  if (!node || !accessKey) return
  try {
    const response = await fetch('/poste', {
      headers: { authorization: 'Bearer ' + accessKey },
      redirect: 'error',
      cache: 'no-store',
    })
    if (!response.ok) throw Error()
    const { base, resume, restored } = await response.json()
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
    const select = node.querySelector('select')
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
