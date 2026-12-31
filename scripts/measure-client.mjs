// Une seule entrée Vite pour partager les modules et leurs caches, même après
// un rechargement à chaud. Ce fichier n'est pas inclus dans le jeu compilé.
export { GameClient } from '../src/client.mjs'
export { step, createGame } from '../src/simulation.mjs'
export { profile } from '../src/profile.mjs'
export { preparePort } from '../src/port-media.mjs'
export { prepareWreck } from '../src/crash-art.mjs'
export { prepareFleet } from '../src/fleet-art.mjs'
export { fieldHooks } from '../src/vehicles.mjs'
export { createVisit } from '../src/refuge.mjs'

export { prepareMetro } from '../src/metro-art.mjs'
