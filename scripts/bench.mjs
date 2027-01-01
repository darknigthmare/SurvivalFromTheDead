import { measure, summarize } from './port-meter.mjs'
const get = (id) => document.getElementById(id)
get('credits').textContent = __LICENSES__
get('again').onclick = () => location.reload()
const output = (name, value) => {
  const el = document.createElement('div')
  for (const [kind, text] of [
    ['dt', name],
    ['dd', value],
  ]) {
    const item = document.createElement(kind)
    item.textContent = text
    el.append(item)
  }
  get('numbers').append(el)
}
const ms = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' ms'
get('go').onclick = async () => {
  const walk = get('scene').value === 'walk',
    quality = get('quality').value,
    prog = get('progress')
  for (const id of ['scene', 'quality', 'go']) get(id).disabled = true
  const message = get('status')
  message.textContent = 'Préparation des matériaux et du port…'
  get('again').hidden = false
  get('again').textContent = 'Interrompre'
  get('cover').hidden = true
  let background = document.hidden
  const interrupt = () => {
    background ||= document.hidden
  }
  document.addEventListener('visibilitychange', interrupt)
  try {
    const result = await measure({ quality, walk }, (i, max) => {
      if (background) throw Error('Fenêtre masquée, relancez l’essai au premier plan.')
      prog.max = max
      prog.value = i
      message.textContent = i <= 5 ? `Préchauffage · ${i} sur 5` : `Mesure · ${i - 5} images sur ${max - 5}`
    })
    const report = summarize(result, walk)
    // Browser launches and the command line can have different GPU flags.
    report.browser = 'interactif · ' + navigator.userAgent
    get('hardware').textContent = report.renderer
    report.runs.forEach((v, i) => output('Série ' + (i + 1) + ' · P95', ms(v.fenceMs.p95)))
    output('GPU · P95', report.gpuMs ? ms(report.gpuMs.p95) : '—')
    output('Pixels', report.resolution.join(' × '))
    output('Textures', report.memory.textures)
    output('Appels / image', Math.round(report.runs[1].calls.mean))
    output('Triangles / image', Math.round(report.runs[1].triangles.mean).toLocaleString('fr-FR'))
    const save = get('export')
    save.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }))
    save.download = `massilia-${report.scene}-${quality}.json`
    save.hidden = false
    message.textContent = report.software
      ? 'Pilote logiciel détecté. Ce relevé ne qualifie pas une carte graphique.'
      : 'Mesure terminée. Comparez les résultats à résolution, navigateur et qualité identiques.'
  } catch (error) {
    message.textContent = 'Essai interrompu · ' + error.message
  } finally {
    document.removeEventListener('visibilitychange', interrupt)
    get('go').hidden = true
    get('again').textContent = 'Recommencer'
  }
}
