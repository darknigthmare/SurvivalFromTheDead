// Quatre places réservées aux survivants. L'aviateur et les conducteurs
// appartiennent au détachement. Le compteur est celui du port, à 60 Hz.
export const stranded = { name: 'Convoi abandonné', x: -108, z: 66 }
export const convoy = { kind: 'convoy', name: 'Convoi Est', x: 106, z: 78, capacity: 4 }
export const floatplane = { kind: 'floatplane', name: 'Hydravion', x: 58, z: -76, capacity: 4 }
export const tools = { name: 'Kit moteur', x: 42, z: -58 }
export const routes = [convoy, floatplane]
export const rendezvous = [...routes, tools]
export const hasRoutes = (mode) => !['factions', 'infected', 'royale', 'bunker'].includes(mode)
