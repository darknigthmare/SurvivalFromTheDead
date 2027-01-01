import { accountFor } from './online.mjs'
import { labels, describe } from './scavenger-raid.mjs'
import { catalog } from './scavenger-inventory.mjs'

export function marketPanel(node, access) {
  const endpoint = (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/escouade'
  const key = 'sftd.escouade.' + endpoint,
    original = key + '.local'
  let store,
    token,
    busy = false
  try {
    store = window.localStorage
    token = accountFor(endpoint, store)
  } catch {}
  if (!token || !access) {
    node.textContent = 'Activez le stockage local et utilisez une invitation privée.'
    return
  }
  node.innerHTML =
    '<div role="status" aria-live="polite">Ouverture du registre…</div><div class="counter"></div><button id="refreshMarket">Actualiser</button>'
  const status = node.querySelector('[role=status]'),
    content = node.querySelector('.counter')
  const $ = (sel) => node.querySelector(sel)
  const refresh = $('#refreshMarket')
  refresh.onclick = () => order('list')
  const back = document.createElement('button')
  back.textContent = 'Revenir à mon compte local'
  back.hidden = !store.getItem(original)
  back.onclick = () => {
    if (busy || !store.getItem(original)) return
    store.setItem(key, store.getItem(original))
    store.removeItem(original)
    marketPanel(node, access)
  }
  node.append(back)
  async function order(op, extra = {}) {
    if (busy) return
    busy = true
    content.inert = true
    status.textContent = 'Transmission…'
    try {
      const writing = ['buy', 'sell', 'cancel'].includes(op)
      const pending = key + '.ordre'
      let reference
      if (writing) {
        const signature = JSON.stringify([op, extra])
        let old
        try {
          old = JSON.parse(sessionStorage.getItem(pending))
        } catch {}
        reference =
          old?.signature === signature
            ? old.reference
            : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
                b.toString(16).padStart(2, '0'),
              ).join('')
        try {
          sessionStorage.setItem(pending, JSON.stringify({ signature, reference }))
        } catch {}
      }
      const answer = await fetch('/marche', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authorization: 'Bearer ' + access,
          'X-Massilia-Profile': token,
        },
        body: JSON.stringify({ op, ...extra, order: reference }),
        cache: 'no-store',
        redirect: 'error',
      })
      const result = await answer.json()
      if (writing && (answer.ok || answer.status === 409)) {
        try {
          sessionStorage.removeItem(pending)
        } catch {}
      }
      if (!answer.ok) {
        status.textContent = result.error || 'Accès impossible. Vérifiez votre invitation.'
        return
      }
      if (op === 'redeem' && /^[a-f0-9]{64}$/.test(result.token)) {
        if (!store.getItem(original)) store.setItem(original, token)
        store.setItem(key, result.token)
        token = result.token
        back.hidden = false
      }
      if (!node.isConnected) return
      status.textContent = result.duplicate
        ? 'Ordre déjà enregistré · Consultez vos reçus'
        : {
            pair: 'Code privé valable deux minutes dans ce registre',
            redeem: 'Compte associé',
            revoke: 'Accès secondaires révoqués',
            sell: 'Lot réservé à la vente',
            cancel: 'Lot restitué',
            buy: 'Lot livré',
          }[op] || ''
      draw(result)
    } catch {
      status.textContent = 'Connexion perdue. Actualisez le registre avant toute nouvelle transaction.'
    } finally {
      busy = false
      content.inert = false
    }
  }
  function draw({ stats, offers, primary, code, shared, history = [] }) {
    const choices = Object.keys(catalog).filter((item) => stats.items[item])
    content.innerHTML = `<section class="post-info"><div class="post-summary"><span>Casier · ${stats.id}</span><strong>${stats.credits} CR</strong></div>
      <small>${stats.evacs} extractions · ${stats.wins || 0} victoires · ${stats.kills} infectés · ${stats.sales || 0} ventes · ${stats.purchases || 0} achats</small>
      <p>${describe(stats)}</p>${shared ? '<small>Registre partagé · Casier et marché synchronisés</small>' : ''}</section>
      <h3>Lots disponibles · ${offers.length}</h3>
      ${offers.length ? offers.map((e, i) => `<div class="row"><span>${labels[e.item]} × ${e.n} · ${e.price} CR<small>${e.mine ? 'Votre lot' : 'Casier ' + e.vendor}</small></span><button data-lot="${i}" ${!e.mine && e.price > stats.credits ? 'disabled' : ''}>${e.mine ? 'Retirer' : 'Acheter'}</button></div>`).join('') : '<small>Aucun lot en vente.</small>'}
      <h3>Vendre un lot</h3>
      ${
        choices.length
          ? `<label class="row">Ressource<select id="lotType">${choices.map((item) => `<option value="${item}">${labels[item]} · ${stats.items[item]}</option>`).join('')}</select></label>
       <label class="row">Unités<input id="lotQty" required step="1" type="number" min="1" value="1"></label>
       <label class="row">Prix du lot en CR<input id="lotPrice" required step="1" type="number" min="1" max="10000"></label>
       <small>Jusqu’à quatre lots. Les objets sont réservés jusqu’à l’achat ou au retrait du lot.</small>
       <button id="sellLot" class="primary">Mettre en vente</button>`
          : '<small>Pour approvisionner ce casier, sélectionnez le dépôt avant une expédition et évacuez avec du butin.</small>'
      }
      <h3>${shared ? 'Compte partagé entre les hôtes' : 'Compte sur ce serveur'}</h3>
      <small>Les crédits, les résultats et le casier suivent le compte. La progression solo reste sur cet appareil.</small>
      ${
        primary
          ? `${code ? `<p>Code privé · <strong>${code}</strong></p><small>Saisissez ce code uniquement sur votre autre appareil. Il donne accès au compte.</small>` : ''}
      <button id="newPair">Obtenir un code privé</button>
      <label class="row">Code de l’autre appareil<input id="linkCode" maxlength="12" autocomplete="off"></label>
      <button id="usePair">Utiliser ce compte ici</button><button id="unlink">Révoquer les appareils associés</button>`
          : '<p>Appareil associé</p>'
      }`
    if (history.length) {
      const drawer = document.createElement('details'),
        head = document.createElement('summary')
      head.textContent = 'Mes derniers reçus · ' + history.length
      drawer.append(head)
      const kinds = { sell: 'Mise en vente', cancel: 'Retrait', buy: 'Achat', sold: 'Vente' }
      for (const row of history) {
        const line = document.createElement('p'),
          stamp = document.createElement('small')
        const amount = (row.action === 'buy' ? '−' : row.action === 'sold' ? '+' : '') + row.price + ' CR'
        line.textContent = kinds[row.action] + ' · ' + labels[row.item] + ' × ' + row.n + ' · ' + amount
        stamp.textContent =
          'Lot ' + row.id.slice(0, 8).toUpperCase() + ' · ' + new Date(row.at).toLocaleString('fr-FR')
        line.append(document.createElement('br'), stamp)
        drawer.append(line)
      }
      content.querySelector('section').append(drawer)
    }
    content.querySelectorAll('[data-lot]').forEach((b) => {
      const offer = offers[b.dataset.lot]
      b.onclick = () => order(offer.mine ? 'cancel' : 'buy', { id: offer.id })
    })
    if (choices.length) {
      const type = $('#lotType'),
        qty = $('#lotQty'),
        price = $('#lotPrice')
      const suggest = () => {
        if (qty.value && qty.validity.valid)
          price.value = Math.min(10000, catalog[type.value].value * qty.value)
      }
      type.onchange = () => {
        qty.max = Math.min(100, stats.items[type.value])
        qty.value = Math.max(1, Math.min(+qty.max, +qty.value))
        suggest()
      }
      qty.oninput = suggest
      type.onchange()
      $('#sellLot').onclick = () => {
        if (qty.reportValidity() && price.reportValidity())
          order('sell', { item: type.value, n: +qty.value, price: +price.value })
      }
    }
    if (primary) {
      $('#newPair').onclick = () => order('pair')
      $('#usePair').onclick = () => order('redeem', { code: $('#linkCode').value.trim().toLowerCase() })
      $('#unlink').onclick = () => order('revoke')
    }
  }
  order('list')
}
