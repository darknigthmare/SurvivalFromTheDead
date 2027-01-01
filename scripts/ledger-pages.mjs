import {
  closeSync,
  fsyncSync,
  linkSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { accountsAt, parseAccount } from './accounts.mjs'
import { validateBook } from './market.mjs'

// Chaque machine écrit exclusivement sa réplique et ses reçus en attente.
// Les deux publient des pages immuables par lien physique exclusif sur le
// volume partagé. Un seul numéro de page peut être remporté par écriture.
export const replicaName = 'replique-marche.json'
const localRecord = /^(?:[a-f0-9]{64}|lien-[a-f0-9]{64}|marche)\.json$/
const sequence = (root, n) => join(root, String(n).padStart(14, '0') + '.ordre')
const marker = (root) => join(root, 'registre.json')
const uuid = (id) => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id)
function checkDocs(records) {
  if (!records || typeof records !== 'object' || Array.isArray(records))
    throw Error('Écritures du registre invalides')
  for (const [name, text] of Object.entries(records)) {
    if (typeof text !== 'string') throw Error('Document invalide')
    if (name === 'marche.json') validateBook(JSON.parse(text))
    else if (name === 'liaisons.json') {
      const table = JSON.parse(text)
      if (
        !Array.isArray(table) ||
        !table.every(
          ([digest, v]) =>
            /^[a-f0-9]{64}$/.test(digest) && /^[a-f0-9]{64}$/.test(v.owner) && Number.isSafeInteger(v.until),
        )
      )
        throw Error('Appareils invalides')
    } else if (/^lien-[a-f0-9]{64}\.json$/.test(name)) {
      const { owner, rev } = JSON.parse(text)
      if (!/^[a-f0-9]{64}$/.test(owner) || !Number.isSafeInteger(rev)) throw Error('Lien de profil invalide')
    } else if (/^[a-f0-9]{64}\.json$/.test(name)) parseAccount(text)
    else throw Error('Type de document inconnu')
  }
}
function read(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}
function flushDir(root) {
  const fd = openSync(root, 'r')
  try {
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
}
// La page est complète et synchronisée avant de pouvoir être vue par le pair.
// Une tentative perdante ne remplace jamais le gagnant.
export function publish(root, path, record, replace = false) {
  const tmp = join(root, '.' + randomUUID() + '.tmp')
  writeFileSync(tmp, JSON.stringify(record), { mode: 0o600, flag: 'wx', flush: true })
  try {
    if (replace) renameSync(tmp, path)
    else linkSync(tmp, path)
    flushDir(root)
  } finally {
    try {
      unlinkSync(tmp)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
}
function roots(dir, root) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const local = realpathSync(dir) + sep,
    shared = realpathSync(root) + sep
  if (shared.startsWith(local) || local.startsWith(shared))
    throw Error('Séparez le volume partagé des données locales.')
}
export function initLedger(dir, root) {
  roots(dir, root)
  if (readdirSync(root).length || read(join(dir, replicaName)))
    throw Error('Choisissez un registre vide et un hôte non associé.')
  accountsAt(dir).recover()
  const docs = {}
  for (const file of readdirSync(dir).filter((name) => localRecord.test(name)))
    docs[file] = readFileSync(join(dir, file), 'utf8')
  checkDocs(docs)
  const id = randomUUID(),
    revision = randomUUID()
  publish(root, sequence(root, 0), { version: 1, id, revision, seq: 0, parent: null, kind: 'origine', docs })
  publish(root, marker(root), { version: 1, id })
  publish(dir, join(dir, replicaName), { version: 1, id, seq: 0, revision, docs })
}
function identity(root) {
  const data = read(marker(root))
  if (data?.version !== 1 || !uuid(data.id)) throw Error('Volume du marché indisponible ou non initialisé.')
  return data.id
}
export function journalAt(dir, root, afterPublished) {
  roots(dir, root)
  const path = join(dir, replicaName)
  const id = identity(root)
  let cache = read(path)
  if (cache) {
    if (
      cache.id !== id ||
      cache.version !== 1 ||
      !Number.isSafeInteger(cache.seq) ||
      cache.seq < 0 ||
      !uuid(cache.revision)
    )
      throw Error('Le registre du volume ne correspond pas à la réplique.')
    checkDocs(cache.docs)
  } else {
    if (readdirSync(dir).some((name) => localRecord.test(name) || name === 'pending.json'))
      throw Error('Les casiers de ce poste ne sont pas vides. Utilisez des données séparées.')
    cache = { version: 1, id, seq: -1, revision: null, docs: {} }
  }
  function catchUp() {
    if (identity(root) !== id) throw Error('Le volume actif a changé.')
    if (cache.seq !== -1 && read(sequence(root, cache.seq))?.revision !== cache.revision)
      throw Error('Journal incomplet ou divergent.')
    let next = cache
    while (true) {
      const n = next.seq + 1
      const page = read(sequence(root, n))
      if (!page) break
      if (
        page.version !== 1 ||
        page.id !== id ||
        page.seq !== n ||
        !uuid(page.revision) ||
        page.parent !== next.revision
      )
        throw Error('Ordre du journal invalide.')
      checkDocs(page.docs)
      next = { version: 1, id, seq: n, revision: page.revision, docs: { ...next.docs, ...page.docs } }
    }
    if (next.seq < 0 || identity(root) !== id) throw Error('Registre inaccessible.')
    if (next !== cache) {
      publish(dir, path, next, true)
      cache = next
    }
    return cache.seq
  }
  catchUp()
  function transact(kind, fn) {
    for (let attempt = 0; attempt < 12; attempt++) {
      catchUp()
      const docs = {}
      const result = fn({
        get: (name) => docs[name] ?? cache.docs[name],
        set: (name, text) => {
          docs[name] = text
        },
      })
      if (!Object.keys(docs).length) return result
      checkDocs(docs)
      const seq = cache.seq + 1,
        revision = randomUUID()
      if (identity(root) !== id) throw Error('Le volume actif a changé.')
      try {
        publish(root, sequence(root, seq), {
          version: 1,
          id,
          seq,
          revision,
          parent: cache.revision,
          kind,
          docs,
        })
      } catch (error) {
        if (error.code === 'EEXIST') continue
        throw error
      }
      afterPublished?.({ seq, kind })
      // Le lien durable est le point de validation. Un défaut de copie locale
      // ultérieur ne doit pas faire croire à un échec du retrait déjà effectué.
      try {
        catchUp()
      } catch {}
      return result
    }
    throw Error('Marché très actif, actualisez les offres.')
  }
  return { id, transact, catchUp, cached: { get: (name) => cache.docs[name] } }
}
