// Build-time adapter. Only public survey products and the revision go into the game.
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const sdkRevision = '53651bb6ad7a5ea70e412458ddf376cabe88b800'

export async function sdkAt(dir, revision = sdkRevision) {
  const cwd = resolve(dir, 'earth')
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  if (
    revision !== sdkRevision ||
    git('rev-parse', 'HEAD') !== sdkRevision ||
    git('status', '--porcelain', '--', 'sdk')
  )
    throw Error('Copie propre du SDK Earth requise · ' + sdkRevision)
  return import(pathToFileURL(resolve(cwd, 'sdk/index.mjs')))
}

// Resolve the inverse of the *active* SDK, including ellipsoidal height.
// Main does not yet include the optional inverse from Earth PR 6.
// Calibrate the local Jacobian using the SDK itself, then close the residual.
export function unprojector(frame, origin) {
  const d = 1e-4
  const dx = frame.project({ ...origin, lon: origin.lon + d }).x / d
  const dz = frame.project({ ...origin, lat: origin.lat + d }).z / d
  return (x, z) => {
    const point = { lon: origin.lon + x / dx, lat: origin.lat + z / dz, height: 0 }
    for (let i = 0; i < 6; i++) {
      const p = frame.project(point)
      if (Math.hypot(p.x - x, p.z - z, p.y) < 1e-7) return point
      point.lat += (z - p.z) / dz
      point.lon += (x - p.x) / dx
      point.height -= p.y
    }
    throw Error('Projection Earth hors tolérance')
  }
}

// Tensor of 16 control points per sector. The values in a grid are absolute
// WGS84 positions, never locally approximated coordinates from another game.
export function controlGrid(inverse, west, r) {
  const nodes = Array.from({ length: 16 }, (_, i) => {
    const p = inverse(west + ((r - west) * (i % 4)) / 3, -r + (2 * r * Math.floor(i / 4)) / 3)
    return [p.lon, p.lat, p.height]
  })
  return { west, r, nodes }
}
