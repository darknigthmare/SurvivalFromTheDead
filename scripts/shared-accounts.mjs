import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { accountsAt } from './accounts.mjs'
import { journalAt, publish, replicaName } from './ledger-pages.mjs'
import { TradeError } from './market.mjs'

const validOwner = (id) => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id)
const orders = ['sell', 'buy', 'cancel', 'pair', 'redeem', 'revoke', 'list']
export function serviceAccounts(dir, root, options = {}) {
  if (!root) {
    if (existsSync(join(dir, replicaName)))
      throw Error('Ce poste appartient à un registre partagé. Définissez MASSILIA_LEDGER.')
    return accountsAt(dir, options.now)
  }
  const ledger = journalAt(dir, root, options.afterPublished)
  const pending = join(dir, 'bilans-en-attente')
  mkdirSync(pending, { recursive: true, mode: 0o700 })
  const database = (store) => accountsAt(dir, options.now, store)
  function applyReceipt(receipt) {
    const { register, owner, match, outcome, train, player } = receipt
    if (register !== ledger.id || !validOwner(owner) || typeof match !== 'string' || !match)
      throw Error('Reçu en attente invalide.')
    return ledger.transact('bilan', (store) =>
      database(store)
        .byHash(owner)
        .settle(match, { outcome, extraction: train ? { exit: { kind: 'train' } } : null }, player),
    )
  }
  // Une fin de partie déjà remportée reste acquise pendant une coupure.
  // Le rejeu du même couple (compte, partie) ne donne aucun second gain.
  function settle(owner, match, game, p) {
    if (!game.outcome) return account(owner).summary()
    const receipt = {
      register: ledger.id,
      owner,
      match,
      outcome: game.outcome,
      train: game.extraction?.exit?.kind === 'train',
      player: {
        infectedKills: p.infectedKills,
        loot: p.loot,
        left: !!p.left,
        locker: !!p.locker,
        raid: { bag: { items: p.raid?.bag?.items ?? {} } },
      },
    }
    const path = join(pending, randomUUID() + '.json')
    publish(pending, path, receipt)
    let stats
    try {
      stats = applyReceipt(receipt)
    } catch {
      return { ...database(ledger.cached).byHash(owner).summary(), awaiting: true }
    }
    try {
      unlinkSync(path)
    } catch {}
    return stats
  }
  function recover() {
    ledger.catchUp()
    for (const name of readdirSync(pending)
      .filter((file) => file.endsWith('.json'))
      .sort()) {
      const path = join(pending, name)
      applyReceipt(JSON.parse(readFileSync(path, 'utf8')))
      unlinkSync(path)
    }
  }
  function account(owner) {
    if (!validOwner(owner)) return
    const read = (method) => ledger.transact('lecture', (store) => database(store).byHash(owner)[method]())
    return {
      id: owner,
      summary: () => read('summary'),
      load: () => read('load'),
      settle: (match, game, p) => settle(owner, match, game, p),
      issue(match, choice, p) {
        // Ne pas créditer le sac d’un retrait qui aurait perdu la course
        // au dernier lot. Chaque essai se fait sur sa copie privée.
        const { transfer, clone } = ledger.transact('retrait', (store) => {
          const clone = { locker: p.locker, raid: { bag: { ...p.raid.bag, items: { ...p.raid.bag.items } } } }
          const transfer = database(store).byHash(owner).issue(match, choice, clone)
          return { transfer, clone }
        })
        p.locker = clone.locker
        if (transfer) p.raid.bag.items = clone.raid.bag.items
        return transfer
      },
    }
  }
  recover()
  return {
    register: ledger.id,
    recover,
    resume: account,
    open: (token) => ledger.transact('lecture', (store) => account(database(store).open(token)?.id)),
    trade(token, body) {
      if (!orders.includes(body?.op)) throw new TradeError('Opération inconnue.')
      recover()
      const answer = ledger.transact(body.op, (store) => database(store).trade(token, body))
      return { ...answer, shared: true }
    },
  }
}
