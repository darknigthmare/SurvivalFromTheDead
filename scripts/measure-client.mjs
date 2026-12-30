// Une seule entrée Vite pour partager les modules et leurs caches, même après
// un rechargement à chaud. Ce fichier n'est pas inclus dans le jeu compilé.
export { GameClient } from '../src/client.mjs'
export { step, createGame } from '../src/simulation.mjs'
export { profile } from '../src/profile.mjs'
export { preparePort } from '../src/port-media.mjs'
export { prepareWreck } from '../src/crash-art.mjs'
