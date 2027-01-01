import { randomBytes, randomUUID, createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, renameSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { catalog } from '../src/scavenger-inventory.mjs'

const validHash = (s) => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s)
const hash = (token) => createHash('sha256').update(token).digest('hex')
const amount = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max
const lot = (e) =>
  typeof e?.item === 'string' && Object.hasOwn(catalog, e.item) && amount(e.n, 100) && amount(e.price, 10000)
export function validateBook(book) {
  if (
    !Array.isArray(book) ||
    book.some(
      (e) => !lot(e) || !validHash(e.seller) || typeof e.id !== 'string' || !/^[0-9a-f-]{36}$/.test(e.id),
    ) ||
    new Set(book.map((e) => e.id)).size !== book.length
  )
    throw Error('Marché invalide')
  return book
}
function atomic(file, text) {
  const tmp = file + '.' + randomUUID() + '.tmp'
  writeFileSync(tmp, text, { mode: 0o600, flag: 'wx', flush: true })
  renameSync(tmp, file)
}
export class TradeError extends Error {}

// Un seul processus écrit dans le volume. Toute opération interrompue après
// validation du journal finit par installer exactement les mêmes soldes.
export function marketAt(dir, byHash, parse, now = Date.now, store) {
  const validate = validateBook
  const pending = join(dir, 'pending.json'),
    offers = join(dir, 'marche.json')
  const localCodes = new Map()
  function recover() {
    if (store || !existsSync(pending)) return
    const { writes, book } = JSON.parse(readFileSync(pending, 'utf8'))
    validate(book)
    for (const [id, state] of Object.entries(writes)) {
      if (!validHash(id)) throw Error('Profil invalide')
      parse(JSON.stringify(state))
    }
    for (const [id, state] of Object.entries(writes)) {
      const path = join(dir, id + '.json'),
        text = JSON.stringify(state)
      atomic(path + '.bak', text)
      atomic(path, text)
    }
    atomic(offers, JSON.stringify(book))
    unlinkSync(pending)
  }
  recover()
  function open(token) {
    if (!validHash(token)) return
    const digest = hash(token)
    const name = 'lien-' + digest + '.json'
    const alias = join(dir, name)
    const raw = store ? store.get(name) : existsSync(alias) ? readFileSync(alias, 'utf8') : undefined
    if (raw === undefined) return byHash(digest)
    const { owner, rev } = JSON.parse(raw)
    if (!validHash(owner)) throw Error('Lien invalide')
    const acc = byHash(owner)
    if ((acc.load().rev ?? 0) !== rev) return
    return acc
  }
  function trade(token, body) {
    recover()
    let acc = open(token)
    const fail = (text) => {
      throw new TradeError(text)
    }
    const { op, item, n, price, id, code } = body ?? {}
    if (!acc && op !== 'redeem') fail('Accès révoqué. Revenez au compte local.')
    const raw = store
      ? store.get('marche.json')
      : existsSync(offers)
        ? readFileSync(offers, 'utf8')
        : undefined
    const book = raw === undefined ? [] : validate(JSON.parse(raw))
    // Les codes ne circulent qu'entre les deux écrans. Le registre conserve
    // les empreintes des liens et des codes limités à deux minutes.
    const codes = store ? new Map(JSON.parse(store.get('liaisons.json') ?? '[]')) : localCodes
    const writes = {}
    const reply = {}
    for (const [key, c] of codes) if (c.until <= now()) codes.delete(key)
    if (op === 'redeem') {
      const key = typeof code === 'string' ? hash(code) : ''
      const entry = codes.get(key)
      if (!entry) fail('Code inconnu ou expiré.')
      acc = byHash(entry.owner)
      const rev = acc.load().rev ?? 0
      if (rev !== entry.rev) fail('Code expiré.')
      codes.delete(key)
      token = randomBytes(32).toString('hex')
      const alias = 'lien-' + hash(token) + '.json'
      const link = JSON.stringify({ owner: acc.id, rev })
      if (store) store.set(alias, link)
      else atomic(join(dir, alias), link)
      reply.token = token
    }
    const primary = hash(token) === acc.id
    const s = acc.load()
    const nonce = body?.order
    if (nonce !== undefined && !(typeof nonce === 'string' && /^[a-f0-9]{32}$/.test(nonce)))
      fail('Référence de commande invalide.')
    const log = (target, action, offer) => {
      const { id, item, n, price } = offer
      target.orders ??= []
      target.orders.unshift({
        id,
        item,
        n,
        price,
        action,
        at: now(),
        ...(target === s && nonce ? { nonce } : {}),
      })
      target.orders.length = Math.min(64, target.orders.length)
    }
    const previous = nonce && s.orders?.find((r) => r.nonce === nonce)
    if (previous) {
      if (
        previous.action !== op ||
        (op === 'sell'
          ? item !== previous.item || price !== previous.price || n !== previous.n
          : id !== previous.id)
      )
        fail('Référence de commande déjà utilisée.')
      return { ...trade(token, { op: 'list' }), duplicate: true }
    }
    if (op === 'pair' || op === 'revoke') {
      if (!primary) fail('Utilisez l’appareil principal.')
      for (const [key, c] of codes) if (c.owner === acc.id) codes.delete(key)
      if (op === 'pair') {
        reply.code = randomBytes(6).toString('hex')
        codes.set(hash(reply.code), { owner: acc.id, until: now() + 120000, rev: s.rev ?? 0 })
      } else s.rev = (s.rev ?? 0) + 1
    } else if (op === 'sell') {
      if (!lot(body)) fail('Lot de 1 à 100 unités, prix total de 1 à 10 000 crédits.')
      if (book.length >= 500 || book.filter((e) => e.seller === acc.id).length >= 4)
        fail('Marché complet ou quatre lots déjà en vente.')
      let rest = n
      for (const stack of s.locker) {
        if (stack.item !== item) continue
        const part = Math.min(stack.n, rest)
        stack.n -= part
        rest -= part
      }
      if (rest) fail('Quantité insuffisante dans le casier.')
      s.locker = s.locker.filter((e) => e.n)
      book.push({ seller: acc.id, item, n, price, id: randomUUID() })
      log(s, op, book.at(-1))
    } else if (op === 'cancel' || op === 'buy') {
      const pos = book.findIndex((e) => e.id === id)
      if (pos === -1) fail('Lot déjà retiré ou vendu. Actualisez le marché.')
      const [offer] = book.splice(pos, 1)
      if (op === 'cancel') {
        if (offer.seller !== acc.id) fail('Seul le vendeur peut retirer ce lot.')
      } else {
        if (offer.seller === acc.id) fail('Vous possédez déjà ce lot.')
        if (s.credits < offer.price) fail('Solde insuffisant.')
        const vendor = byHash(offer.seller).load()
        s.credits -= offer.price
        vendor.credits += offer.price
        vendor.sales = (vendor.sales ?? 0) + 1
        s.purchases = (s.purchases ?? 0) + 1
        log(vendor, 'sold', offer)
        writes[offer.seller] = vendor
      }
      log(s, op, offer)
      s.locker.push({ id: randomUUID(), item: offer.item, n: offer.n })
    } else if (!['list', 'redeem'].includes(op)) fail('Opération inconnue.')
    if (['sell', 'buy', 'cancel', 'revoke'].includes(op)) {
      writes[acc.id] = s
      for (const state of Object.values(writes)) {
        delete state.restored
        parse(JSON.stringify(state))
      }
      validate(book)
      if (store) {
        for (const [id, state] of Object.entries(writes)) store.set(id + '.json', JSON.stringify(state))
        store.set('marche.json', JSON.stringify(book))
      } else {
        atomic(pending, JSON.stringify({ writes, book }))
        recover()
      }
    }
    if (store && ['pair', 'redeem', 'revoke'].includes(op))
      store.set('liaisons.json', JSON.stringify([...codes]))
    return {
      ...reply,
      primary,
      stats: acc.summary(),
      history: (s.orders ?? []).slice(0, 8).map(({ nonce, ...receipt }) => receipt),
      offers: book.map(({ seller, ...e }) => ({
        ...e,
        mine: acc.id === seller,
        vendor: seller.slice(0, 8).toUpperCase(),
      })),
    }
  }
  return { open, trade, recover }
}
