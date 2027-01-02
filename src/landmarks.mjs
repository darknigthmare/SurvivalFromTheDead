import { cable, clinic, fuse, heli, register } from './alps-layout.mjs'
import { archive, dossier, generator, shafts } from './bunker-layout.mjs'
import { rendezvous } from './evac-layout.mjs'
import { landings, portals, uplinks } from './heights-layout.mjs'
import { stationsOf } from './manhattan-layout.mjs'
import { breaker, metroStops, terminal } from './metro-layout.mjs'
import * as paris from './paris-layout.mjs'
import { wardLayout } from './tokyo-layout.mjs'
import { exits, relays } from './world-layout.mjs'

// Rien ne se pose devant un objectif, une sortie ou un appareil à manœuvrer.
export function objectives(g) {
  const wide = (list) => list.map(({ x, z }) => ({ x, z, wide: 5 }))
  if (g.phase === 'ground') return wide([...exits, ...relays, ...rendezvous])
  if (g.phase === 'metro') return [breaker, terminal, ...metroStops.map((s) => s.lift)]
  if (g.phase === 'alps') return wide([clinic, register, fuse, cable, heli])
  if (g.phase === 'heights') return [...uplinks, ...landings, ...portals.map((p) => p.entry)]
  if (g.phase === 'bunker') return [generator, archive, dossier, ...shafts]
  if (g.phase === 'paris') return [...paris.stations, ...paris.hatches, paris.landing, paris.line, paris.bypass]
  if (g.phase === 'tokyo') return g.tokyo?.ward ? Object.values(wardLayout(g.tokyo.ward.route).posts) : []
  if (g.manhattan && g.manhattan.room !== 'street') return stationsOf(g)
  return Object.values(g.earth?.posts ?? {})
}
