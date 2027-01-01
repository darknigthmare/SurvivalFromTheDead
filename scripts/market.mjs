import { randomBytes, randomUUID, createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, renameSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { catalog } from '../src/scavenger-inventory.mjs'

const validHash = (s) => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s)
const hash = (token) => createHash('sha256').update(token).digest('hex')
const amount = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max
const lot = (e) =>
  typeof e?.item === 'string' && Object.hasOwn(catalog, e.item) && amount(e.n, 100) && amount(e.price, 10000)
function validate(book) {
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
export function marketAt(dir, byHash, parse, now = Date.now) {
  const pending = join(dir, 'pending.json'),
    offers = join(dir, 'marche.json')
  const codes = new Map()
  function recover() {
    if (!existsSync(pending)) return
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
    const digest = hash(token),
      alias = join(dir, 'lien-' + digest + '.json')
    if (!existsSync(alias)) return byHash(digest)
    const { owner, rev } = JSON.parse(readFileSync(alias, 'utf8'))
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
    const book = existsSync(offers) ? validate(JSON.parse(readFileSync(offers, 'utf8'))) : []
    const writes = {}
    const reply = {}
    for (const [key, c] of codes) if (c.until <= now()) codes.delete(key)
    if (op === 'redeem') {
      const entry = codes.get(code)
      if (!entry) fail('Code inconnu ou expiré.')
      acc = byHash(entry.owner)
      const rev = acc.load().rev ?? 0
      if (rev !== entry.rev) fail('Code expiré.')
      codes.delete(code)
      token = randomBytes(32).toString('hex')
      atomic(join(dir, 'lien-' + hash(token) + '.json'), JSON.stringify({ owner: acc.id, rev }))
      reply.token = token
    }
    const primary = hash(token) === acc.id
    const s = acc.load()
    if (op === 'pair' || op === 'revoke') {
      if (!primary) fail('Utilisez l’appareil principal.')
      for (const [key, c] of codes) if (c.owner === acc.id) codes.delete(key)
      if (op === 'pair') {
        reply.code = randomBytes(6).toString('hex')
        codes.set(reply.code, { owner: acc.id, until: now() + 120000, rev: s.rev ?? 0 })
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
        writes[offer.seller] = vendor
      }
      s.locker.push({ id: randomUUID(), item: offer.item, n: offer.n })
    } else if (!['list', 'redeem'].includes(op)) fail('Opération inconnue.')
    if (['sell', 'buy', 'cancel', 'revoke'].includes(op)) {
      writes[acc.id] = s
      for (const state of Object.values(writes)) {
        delete state.restored
        parse(JSON.stringify(state))
      }
      atomic(pending, JSON.stringify({ writes, book: validate(book) }))
      recover()
    }
    return {
      ...reply,
      primary,
      stats: acc.summary(),
      offers: book.map(({ seller, ...e }) => ({
        ...e,
        mine: acc.id === seller,
        vendor: seller.slice(0, 8).toUpperCase(),
      })),
    }
  }
  return { open, trade, recover }
}
