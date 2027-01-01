import test from 'node:test'
import assert from 'node:assert/strict'
import { readVoiceRules, routeVoice, suppressed, voiceBytes } from '../src/voice-route.mjs'

test('Les filtres vocaux du destinataire combinent le canal général et chaque coéquipier', () => {
  for (const bad of [[], null, '1', [4], [-1], [1.5], [null], ['2'], new Array(4).fill(0)])
    assert.equal(readVoiceRules(bad, 2), undefined)
  const raw = [1, 0, 2]
  const rules = readVoiceRules(raw, 2)
  raw[2] = 0
  assert.ok(suppressed(rules, 0, false))
  assert.ok(!suppressed(rules, 0, true))
  assert.ok(suppressed(rules, 1, false))
  assert.ok(suppressed(rules, 1, true))
})

test('Un salon filtre les deux canaux indépendamment et refuse l’émission aux auditeurs', () => {
  const heard = []
  const seats = [0, 1, 2, 3].map((slot) => ({
    slot,
    voice: true,
    peer: {
      readyState: 1,
      bufferedAmount: 0,
      send(data) {
        heard.push([slot, data[1]])
      },
    },
  }))
  const squad = seats.map(({ slot }) => ({ x: 0, y: 0, z: 0, side: slot === 3 ? 1 : 0 }))
  const room = { invited: true, seats, g: { squad, assault: true } }
  seats[1].listenOnly = true
  seats[1].voiceRules = [0, 2]
  seats[2].voiceRules = [1]
  function talk(index, radio) {
    const data = Buffer.alloc(voiceBytes)
    data[0] = Number(radio)
    data[1] = 255
    routeVoice({ room, seat: seats[index] }, data, Date.now())
    return heard.splice(0)
  }
  assert.deepEqual(talk(0, true), [[2, 0]])
  assert.deepEqual(talk(0, false), [[1, 0]])
  assert.deepEqual(talk(1, true), [])
  assert.deepEqual(talk(1, false), [])
  assert.deepEqual(talk(2, true), [
    [0, 2],
    [1, 2],
  ])
  seats[1].voiceRules = [3]
  assert.deepEqual(talk(0, false), [])
  assert.deepEqual(talk(2, true), [[0, 2]])
  assert.deepEqual(talk(3, false), [])
})
