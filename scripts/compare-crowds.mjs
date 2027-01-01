import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Seules des séries prises avec le même cadrage et la même version du
// client autorisent une comparaison. Une chaîne ANGLE n'identifie pas
// un appareil physique de façon certaine, le relevé reste à confirmer.
export function compareCrowds(reports) {
  if (reports.length !== 3) throw Error('Trois relevés distincts requis')
  const rows = []
  const hardware = new Set()
  let expected
  for (const data of reports) {
    if (
      data.software !== false ||
      !data.renderer ||
      /swiftshader|llvmpipe|basic render|software|anonyme/i.test(data.renderer)
    )
      throw Error('Pilote logiciel ou non identifié')
    if (hardware.has(data.renderer)) throw Error('Pilote déjà présent')
    hardware.add(data.renderer)
    const { resolution, browser, quality, scene, actors, webgl, runs } = data
    const walk = ['port-track-v16', 'port-track-v17'].includes(scene),
      frames = walk ? 30 : 15
    if (
      !['port-112-v15', 'port-112-v16', 'port-track-v16', 'port-112-v17', 'port-track-v17'].includes(scene) ||
      actors !== (walk ? 0 : 112) ||
      !browser ||
      !webgl ||
      !['low', 'high'].includes(quality) ||
      resolution?.length !== 2 ||
      !resolution.every((n) => Number.isInteger(n) && n > 0) ||
      runs?.length !== 3
    )
      throw Error('Scène ou équipement incomplet')
    const signature = JSON.stringify([scene, browser, quality, resolution, webgl])
    expected ??= signature
    if (signature !== expected) throw Error('Configurations différentes')
    const p95 = runs.map(({ fenceMs }) => {
      if (fenceMs?.n !== frames || !Number.isFinite(fenceMs.p95) || fenceMs.p95 <= 0)
        throw Error('Série interrompue')
      return fenceMs.p95
    })
    rows.push({
      renderer: data.renderer,
      profile: quality,
      pixels: resolution.join('×'),
      medianOfP95: p95.sort((a, b) => a - b)[1],
      worstP95: p95[2],
      gpuP95: data.gpuMs?.n === 3 * frames ? data.gpuMs.p95 : null,
      geometries: data.memory?.geometries ?? null,
      textures: data.memory?.textures ?? null,
      programs: data.programs ?? null,
      within33ms: p95[2] <= 1000 / 30,
    })
  }
  return rows
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const files = process.argv.slice(2)
  const rows = compareCrowds(
    await Promise.all(files.map(async (file) => JSON.parse(await readFile(file, 'utf8')))),
  )
  console.table(rows)
  if (rows.some((row) => !row.within33ms)) process.exitCode = 1
}
