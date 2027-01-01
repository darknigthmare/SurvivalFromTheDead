import { readVoiceRules, suppressed } from './voice-route.mjs'

const key = 'sftd.voice.last-session'
export function voiceControls(game, listenOnly, notify) {
  let rules = [0],
    session
  function restore(id) {
    if (typeof id === 'string' && session !== id) {
      session = id
      rules = [0]
      try {
        const saved = JSON.parse(sessionStorage.getItem(key))
        if (saved?.session === id) rules = readVoiceRules(saved.rules) ?? [0]
      } catch {}
    }
    notify(rules)
  }
  function toggle(index, mask) {
    while (rules.length <= index) rules.push(0)
    rules[index] = (rules[index] & mask) === mask ? rules[index] & ~mask : rules[index] | mask
    if (session) {
      try {
        sessionStorage.setItem(key, JSON.stringify({ session, rules }))
      } catch {}
    }
    notify(rules)
  }
  function render(node) {
    const intro = document.createElement('p')
    intro.textContent =
      (listenOnly ? 'Écoute seule · Micro désactivé.' : 'Appui pour parler.') +
      ' Appuyez sur un canal pour le couper. Les réglages de cette partie vous concernent uniquement.'
    const status = document.createElement('p')
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')
    node.replaceChildren(intro)
    const buttons = []
    const roster = new Map()
    function refresh() {
      for (const { b, index, mask } of buttons) {
        const pressed = (rules[index] & mask) === mask
        b.setAttribute('aria-pressed', !pressed && rules[index] & mask ? 'mixed' : String(pressed))
        b.disabled = index !== 0 && (rules[0] & mask) === mask
        b.querySelector('small').textContent = b.disabled
          ? 'Groupe coupé'
          : pressed
            ? 'Coupé'
            : (rules[index] | rules[0]) & mask
              ? 'Partiel'
              : 'Actif'
      }
    }
    const ids = [0, ...game.mates.map((mate) => mate.slot + 1).sort((a, b) => a - b)]
    // Un sélecteur pour les grandes escouades évite jusqu’à 147 tabulations.
    let picker
    if (ids.length > 8) {
      const field = document.createElement('label')
      field.className = 'row'
      field.textContent = 'Coéquipier'
      picker = document.createElement('select')
      picker.addEventListener('change', () => {
        for (const [index, row] of roster) row.hidden = Number(picker.value) !== index
        status.textContent = 'J' + picker.value + ' sélectionné'
      })
      for (const index of ids.slice(1)) picker.add(new Option('J' + index, index))
      const last = game.rx?.slot + 1
      if (ids.includes(last)) picker.value = String(last)
      field.append(picker)
      node.append(field)
    }
    for (const index of ids) {
      const row = document.createElement('fieldset')
      const title = document.createElement('legend')
      const person = index ? 'J' + index : 'Toute l’équipe'
      title.textContent = person
      row.append(title)
      for (const [label, mask] of [
        ['Proximité', 1],
        ['Radio', 2],
        ['Les deux', 3],
      ]) {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'secondary'
        b.setAttribute('aria-label', 'Couper · ' + person + ' · ' + label)
        b.append(document.createTextNode(label), document.createElement('small'))
        b.addEventListener('click', () => {
          toggle(index, mask)
          refresh()
          status.textContent = person + ' · ' + label + ' · ' + b.querySelector('small').textContent
        })
        buttons.push({ b, index, mask })
        row.append(b)
      }
      if (picker && index) {
        roster.set(index, row)
        row.hidden = Number(picker.value) !== index
      }
      node.append(row)
    }
    node.append(status)
    refresh()
  }
  return {
    restore,
    render,
    silenced: (slot, radio) => suppressed(rules, slot, radio),
  }
}
