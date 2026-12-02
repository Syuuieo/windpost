import * as THREE from 'three'
import { createMat, makeGlowSprite } from '../materials'
import { applyPbrSet } from '../pbrMaterials'
import type { DioramaTextures } from '../types'

export interface RapanuiPalette {
  tuff: THREE.MeshStandardMaterial
  basalt: THREE.MeshStandardMaterial
  scoria: THREE.MeshStandardMaterial
  coralEye: THREE.MeshStandardMaterial
  obsidian: THREE.MeshStandardMaterial
  flame: THREE.MeshStandardMaterial
}

export function createRapanuiPalette(textures: DioramaTextures): RapanuiPalette {
  return {
    tuff: applyPbrSet(
      createMat('#9c9180', { roughness: 0.9, bumpMap: textures.darkStoneTex, bumpScale: 0.055 }),
      'basalt',
      2,
      3,
      { normalScale: 0.72 },
    ),
    basalt: applyPbrSet(
      createMat('#4a5058', { roughness: 0.88, bumpMap: textures.darkStoneTex, bumpScale: 0.05 }),
      'basalt',
      3,
      2,
      { normalScale: 0.78 },
    ),
    scoria: applyPbrSet(
      createMat('#7e3d2d', { roughness: 0.94, bumpMap: textures.plasterBump, bumpScale: 0.06 }),
      'basalt',
      1.6,
      1.6,
      { useDiffuse: false, normalScale: 0.82 },
    ),
    coralEye: createMat('#f4efe4', { emissive: '#ffdfaa', emissiveIntensity: 0.14, roughness: 0.3 }),
    obsidian: createMat('#12151a', { roughness: 0.16, metalness: 0.38 }),
    flame: createMat('#ffc068', { emissive: '#ff7024', emissiveIntensity: 1.25, roughness: 0.4 }),
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function buildMoaiTorsoGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1.0, 1.0, 4.0, 22, 14)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const x0 = pos.getX(i)
    const y = pos.getY(i) // -2 .. +2
    const z0 = pos.getZ(i)
    const yn = (y + 2) / 4 // 0 (base) .. 1 (neck)
    const angle = Math.atan2(z0, x0)
    const r = Math.hypot(x0, z0)

    if (r < 0.001) continue

    // Broad squared-off shoulders tapering to waist, sloping into neck at top
    const shoulder = smoothstep(0.58, 0.86, yn) * (1 - smoothstep(0.88, 1.0, yn))
    const neckTaper = smoothstep(0.84, 1.0, yn)
    const widthX = (1.56 - 0.16 * smoothstep(0.0, 0.45, yn) + 0.38 * shoulder - 0.68 * neckTaper) * r
    let depthZ = (0.96 - 0.08 * yn + 0.14 * shoulder - 0.32 * neckTaper) * r

    // Square off the monolith silhouette slightly
    const cosA = Math.cos(angle)
    const sinA = Math.sin(angle)
    const boxBlend = 0.24
    const rx = Math.sign(cosA) * Math.pow(Math.abs(cosA), 1 - boxBlend)
    const rz = Math.sign(sinA) * Math.pow(Math.abs(sinA), 1 - boxBlend)

    let fx = rx * widthX
    let fz = rz * depthZ

    // Flatten dorsal back
    if (fz < 0) fz *= 0.82

    // Sculpted pectoral chest plane + rounded belly
    if (sinA > 0.15) {
      const frontMask = smoothstep(0.15, 0.7, sinA)
      const chestBulge = smoothstep(0.52, 0.72, yn) * (1 - smoothstep(0.76, 0.92, yn))
      const bellyBulge = smoothstep(0.1, 0.36, yn) * (1 - smoothstep(0.42, 0.58, yn))
      fz += frontMask * (0.28 * chestBulge + 0.16 * bellyBulge)
    }

    // Subtle stone chiseling variation
    const chisel = Math.sin(y * 3.1 + angle * 4.0) * 0.018
    fx += cosA * chisel
    fz += sinA * chisel

    pos.setXYZ(i, fx, y + 2.0, fz)
  }
  geo.computeVertexNormals()
  return geo
}

function buildMoaiHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1.0, 1.0, 3.85, 32, 24)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const x0 = pos.getX(i)
    const y = pos.getY(i) // -1.925 .. +1.925
    const z0 = pos.getZ(i)
    const yn = y / 1.925 // -1 (chin) .. +1 (crown)
    const r = Math.hypot(x0, z0)
    if (r < 0.001) {
      // Slight backward slant of crown
      pos.setXYZ(i, x0, y, z0 - (yn > 0 ? 0.08 : 0))
      continue
    }

    const angle = Math.atan2(z0, x0)
    const cosA = Math.cos(angle)
    const sinA = Math.sin(angle)

    // Angular monolithic cross-section (wider at jaw/temples, slightly tapered at crown)
    const jawFlare = smoothstep(-0.95, -0.55, yn) * (1 - smoothstep(-0.35, 0.15, yn))
    const crownTaper = smoothstep(0.65, 1.0, yn)
    const halfW = (1.06 + 0.08 * jawFlare - 0.14 * crownTaper) * r
    const halfD = (0.94 - 0.06 * crownTaper) * r

    const rx = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.72)
    const rz = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.76)

    let fx = rx * halfW
    let fz = rz * halfD

    // Planar back of head
    if (fz < 0) fz *= 0.88

    // Front facial sculpting (+Z)
    if (sinA > 0) {
      const front = smoothstep(0.0, 0.65, sinA)
      const ax = Math.abs(fx)

      // 1. Deep overhanging brow ridge (yn ~ 0.34..0.62)
      const browBand = smoothstep(0.28, 0.44, yn) * (1 - smoothstep(0.56, 0.74, yn))
      fz += front * 0.44 * browBand * (1 - smoothstep(0.75, 1.15, ax))

      // 2. Sunken eye sockets beneath brow (yn ~ 0.08..0.34, ax ~ 0.18..0.78)
      const socketY = smoothstep(0.06, 0.2, yn) * (1 - smoothstep(0.26, 0.38, yn))
      const socketX = smoothstep(0.14, 0.32, ax) * (1 - smoothstep(0.62, 0.88, ax))
      fz -= front * 0.36 * socketY * socketX

      // 3. Long concave-bridged aquiline nose + flared alar nostrils
      const noseY = smoothstep(-0.24, -0.1, yn) * (1 - smoothstep(0.32, 0.46, yn))
      const noseTipFlare = smoothstep(-0.22, -0.14, yn) * (1 - smoothstep(-0.08, 0.06, yn))
      const noseWidth = 0.22 + 0.22 * noseTipFlare
      const noseX = 1 - smoothstep(0.06, noseWidth, ax)
      const noseSlope = 0.32 + 0.36 * (1 - (yn + 0.24) / 0.7)
      fz += front * noseY * noseX * noseSlope

      // 4. Hollowed cheek planes flanking the nose/mouth
      const cheekY = smoothstep(-0.55, -0.25, yn) * (1 - smoothstep(0.0, 0.18, yn))
      const cheekX = smoothstep(0.38, 0.62, ax) * (1 - smoothstep(0.85, 1.1, ax))
      fz -= front * 0.14 * cheekY * cheekX

      // 5. Thin austere pursed lips (yn ~ -0.46..-0.34)
      const lipY = smoothstep(-0.48, -0.42, yn) * (1 - smoothstep(-0.38, -0.32, yn))
      const lipX = 1 - smoothstep(0.28, 0.56, ax)
      fz += front * 0.19 * lipY * lipX

      // 6. Strong protruding angular chin & jawline (yn ~ -0.92..-0.62)
      const chinY = smoothstep(-0.96, -0.78, yn) * (1 - smoothstep(-0.68, -0.52, yn))
      const chinX = 1 - smoothstep(0.45, 0.92, ax)
      fz += front * 0.26 * chinY * chinX
    }

    // Iconic slight upward tilt of the Moai gaze
    const tiltZ = -yn * 0.08
    pos.setXYZ(i, fx, y, fz + tiltZ)
  }
  geo.computeVertexNormals()
  return geo
}

function buildMoaiEarGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-0.14, 0.92)
  shape.quadraticCurveTo(0.24, 0.98, 0.26, 0.58)
  shape.lineTo(0.2, -0.48)
  shape.quadraticCurveTo(0.22, -0.96, -0.02, -0.98)
  shape.quadraticCurveTo(-0.2, -0.92, -0.18, -0.42)
  shape.lineTo(-0.18, 0.65)
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  })
  geo.center()
  return geo
}

function buildMoaiForearmGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-0.56, -0.16)
  shape.lineTo(0.46, -0.12)
  shape.quadraticCurveTo(0.62, 0.0, 0.46, 0.14)
  shape.lineTo(-0.52, 0.22)
  shape.quadraticCurveTo(-0.68, 0.04, -0.56, -0.16)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  })
  geo.center()
  return geo
}

function buildPukaoGeometry(): THREE.BufferGeometry {
  // Weathered red scoria topknot drum with top boss (topon)
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.06, 0.0),
    new THREE.Vector2(1.14, 0.22),
    new THREE.Vector2(1.12, 0.68),
    new THREE.Vector2(0.98, 0.92),
    new THREE.Vector2(0.68, 0.98),
    new THREE.Vector2(0.62, 1.18),
    new THREE.Vector2(0.42, 1.24),
    new THREE.Vector2(0.0, 1.24),
  ]
  const geo = new THREE.LatheGeometry(pts, 18)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const a = Math.atan2(z, x)
    const n = 1 + Math.sin(a * 5 + y * 4.2) * 0.032 + Math.cos(a * 3 - y * 2.7) * 0.024
    pos.setXYZ(i, x * n, y, z * n)
  }
  geo.computeVertexNormals()
  return geo
}

let cachedMoaiGeos: {
  torso: THREE.BufferGeometry
  head: THREE.BufferGeometry
  ear: THREE.BufferGeometry
  forearm: THREE.BufferGeometry
  upperArm: THREE.BufferGeometry
  eyeSclera: THREE.BufferGeometry
  pukao: THREE.BufferGeometry
} | null = null

function getMoaiGeos() {
  if (!cachedMoaiGeos) {
    const upperArm = new THREE.CylinderGeometry(0.24, 0.21, 1.65, 10)
    const eyeSclera = new THREE.SphereGeometry(0.22, 12, 8)
    eyeSclera.scale(1.25, 0.62, 0.34)
    cachedMoaiGeos = {
      torso: buildMoaiTorsoGeometry(),
      head: buildMoaiHeadGeometry(),
      ear: buildMoaiEarGeometry(),
      forearm: buildMoaiForearmGeometry(),
      upperArm,
      eyeSclera,
      pukao: buildPukaoGeometry(),
    }
  }
  return cachedMoaiGeos
}

/** 1:1 拉帕努伊摩艾巨石像 (Sculpted volcanic basalt/tuff monolith with deep brow, sunken sockets, aquiline nose, folded arms & weathered Pukao). */
export function createMoaiStatue(
  palette: RapanuiPalette,
  glowTex: THREE.Texture,
  height = 8.4,
  hasPukao = true,
) {
  const moai = new THREE.Group()
  moai.name = 'rapanui-moai-monolith'

  const s = height / 8.4
  const geos = getMoaiGeos()

  const torso = new THREE.Mesh(geos.torso, palette.tuff)
  torso.scale.setScalar(s)
  moai.add(torso)

  // Sculpted upper arms + bent forearms + carved fingers meeting across the abdomen
  for (const side of [-1, 1]) {
    const upperArm = new THREE.Mesh(geos.upperArm, palette.tuff)
    upperArm.scale.setScalar(s)
    upperArm.position.set(side * 1.46 * s, 2.18 * s, 0.16 * s)
    upperArm.rotation.z = side * -0.14
    upperArm.rotation.x = 0.12

    const forearm = new THREE.Mesh(geos.forearm, palette.tuff)
    forearm.scale.set(side * s, s, s)
    forearm.position.set(side * 0.72 * s, 1.15 * s, 0.92 * s)
    forearm.rotation.z = side * -0.15
    forearm.rotation.y = side * -0.22
    moai.add(upperArm, forearm)
  }

  // Iconic elongated angular Moai head
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 5.58 * s, 0.04 * s)
  headGroup.rotation.x = -0.04

  const headMesh = new THREE.Mesh(geos.head, palette.tuff)
  headMesh.scale.setScalar(s)
  headGroup.add(headMesh)

  // Elongated pendant carved ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(geos.ear, palette.tuff)
    ear.scale.setScalar(s)
    ear.position.set(side * 1.06 * s, 0.04 * s, -0.06 * s)
    ear.rotation.y = side * (Math.PI / 2 - 0.12)
    headGroup.add(ear)
  }

  // White coral & dark obsidian inset sacred eyes (Makamaka) seated inside sunken sockets
  const eyeMats: THREE.MeshStandardMaterial[] = []
  const eyeHalos: THREE.Sprite[] = []
  for (const side of [-1, 1]) {
    const scleraMat = palette.coralEye.clone()
    const sclera = new THREE.Mesh(geos.eyeSclera, scleraMat)
    sclera.scale.setScalar(s)
    sclera.position.set(side * 0.44 * s, 0.36 * s, 0.68 * s)
    sclera.rotation.y = side * 0.18

    const pupil = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * s, 0.095 * s, 0.08 * s, 10), palette.obsidian)
    pupil.rotation.x = Math.PI / 2
    pupil.rotation.z = side * -0.18
    pupil.position.set(side * 0.44 * s, 0.36 * s, 0.74 * s)

    const halo = makeGlowSprite(glowTex, '#ffe6b4', 1.85 * s, 0.0)
    halo.position.set(side * 0.44 * s, 0.36 * s, 0.9 * s)
    headGroup.add(sclera, pupil, halo)
    eyeMats.push(scleraMat)
    eyeHalos.push(halo)
  }

  // Weathered red scoria Pukao drum topknot
  if (hasPukao) {
    const pukao = new THREE.Mesh(geos.pukao, palette.scoria)
    pukao.scale.setScalar(s)
    pukao.position.set(0, 1.86 * s, -0.08 * s)
    headGroup.add(pukao)
  }

  moai.add(headGroup)
  return { moai, eyeMats, eyeHalos }
}

/** 1:1 阿胡通加里基海岸仪式石台 + 9 尊并肩摩艾巨石阵. */
export function createAhuTongarikiPlatform(palette: RapanuiPalette, glowTex: THREE.Texture) {
  const grp = new THREE.Group()
  grp.name = 'rapanui-ahu-tongariki'

  // Central basalt ceremonial stone seawall terrace (62 m wide) + sloped stone ramp apron
  const mainWall = new THREE.Mesh(new THREE.BoxGeometry(62, 2.8, 8.6), palette.basalt)
  mainWall.position.y = 1.4
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(60, 0.45, 7.6), palette.tuff)
  upperDeck.position.y = 2.95
  const lowerApron = new THREE.Mesh(new THREE.BoxGeometry(66, 1.15, 13.5), palette.basalt)
  lowerApron.position.set(0, 0.55, 4.2)
  grp.add(mainWall, upperDeck, lowerApron)

  // Cyclopean fitted megalithic stone blocks along front seawall face
  for (let i = -7; i <= 7; i += 1) {
    const bw = 3.6 + ((i * 7) % 3) * 0.25
    const bh = 1.25 + (Math.abs(i) % 2) * 0.35
    const block = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.42), palette.basalt)
    block.position.set(i * 3.9, 1.65 + (i % 2) * 0.28, 4.32)
    grp.add(block)
  }

  // Fitted megalithic wing masonry flanks
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(18, 1.8, 6.2), palette.basalt)
    wing.position.set(side * 39.5, 0.9, 0)
    grp.add(wing)
  }

  const eyeMats: THREE.MeshStandardMaterial[] = []
  const eyeHalos: THREE.Sprite[] = []
  const specs: [number, number, boolean][] = [
    [-25.5, 7.6, false],
    [-19.2, 8.8, true],
    [-12.8, 8.2, false],
    [-6.4, 9.6, true],
    [0, 10.6, true],
    [6.4, 9.3, false],
    [12.8, 8.7, true],
    [19.2, 8.0, false],
    [25.5, 7.5, true],
  ]

  for (const [mx, mh, hasPukao] of specs) {
    const { moai, eyeMats: em, eyeHalos: eh } = createMoaiStatue(palette, glowTex, mh, hasPukao)
    moai.position.set(mx, 3.1, 0)
    grp.add(moai)
    eyeMats.push(...em)
    eyeHalos.push(...eh)
  }

  return { ahu: grp, eyeMats, eyeHalos }
}

/** Organic undulating coastal basalt cliff heightfield + surf foam strip along the South Pacific rim. */
export function createCoastalBasaltCliff(waterY: number) {
  const grp = new THREE.Group()
  grp.name = 'rapanui-coastal-basalt-cliff'

  const WIDTH = 420
  const DEPTH = 12
  const RIM_Z = -38.3
  const geo = new THREE.PlaneGeometry(WIDTH, DEPTH, 128, 8)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const col = new Float32Array(pos.count * 3)

  const wetBasalt = new THREE.Color('#23272e')
  const dryBasalt = new THREE.Color('#424850')
  const turfEdge = new THREE.Color('#4d5a39')
  const cTmp = new THREE.Color()

  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i)
    const vz = pos.getZ(i) // -6 (seaward) .. +6 (landward)
    const tSea = (6 - vz) / DEPTH // 0 at landward edge (+6), 1 at seaward edge (-6)

    // Organic coastline undulation
    const coveNoise =
      Math.sin(vx * 0.045) * 1.35 + Math.cos(vx * 0.11 + 1.1) * 0.72 + Math.sin(vx * 0.23) * 0.34
    const displacedZ = vz - coveNoise * smoothstep(0.15, 0.9, tSea)

    // Steep craggy drop from meadow rim (y ~ 0.02) down below ocean surface (y ~ -3.4)
    const drop = Math.pow(tSea, 1.55) * 3.55
    const crag =
      (Math.sin(vx * 0.19 + vz * 0.7) * 0.28 + Math.cos(vx * 0.37 - vz * 0.5) * 0.16) *
      smoothstep(0.1, 0.85, tSea)
    const vy = 0.02 - drop + crag

    pos.setXYZ(i, vx, vy, displacedZ)

    if (vy < waterY + 0.55) {
      cTmp.copy(wetBasalt)
    } else if (vy > -0.35) {
      cTmp.copy(dryBasalt).lerp(turfEdge, smoothstep(-0.35, 0.05, vy))
    } else {
      cTmp.copy(wetBasalt).lerp(dryBasalt, smoothstep(waterY + 0.55, -0.35, vy))
    }
    col[i * 3] = cTmp.r
    col[i * 3 + 1] = cTmp.g
    col[i * 3 + 2] = cTmp.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.computeVertexNormals()

  const cliffMat = applyPbrSet(
    new THREE.MeshStandardMaterial({
      color: '#858b92',
      vertexColors: true,
      roughness: 0.9,
      flatShading: true,
    }),
    'basalt',
    28,
    2,
    { useDiffuse: false, normalScale: 0.82 },
  )
  const cliffMesh = new THREE.Mesh(geo, cliffMat)
  cliffMesh.position.set(0, 0, RIM_Z - DEPTH * 0.5 + 0.5)
  cliffMesh.receiveShadow = true
  grp.add(cliffMesh)

  // Undulating white Pacific surf foam ribbon hugging the cliff waterline
  const foamGeo = new THREE.PlaneGeometry(WIDTH, 4.2, 128, 2)
  foamGeo.rotateX(-Math.PI / 2)
  const fPos = foamGeo.attributes.position
  for (let i = 0; i < fPos.count; i += 1) {
    const vx = fPos.getX(i)
    const vz = fPos.getZ(i)
    const coveNoise =
      Math.sin(vx * 0.045) * 1.35 + Math.cos(vx * 0.11 + 1.1) * 0.72 + Math.sin(vx * 0.23) * 0.34
    const wave = Math.sin(vx * 0.16) * 0.45
    fPos.setXYZ(i, vx, 0, vz - coveNoise * 0.85 + wave)
  }
  foamGeo.computeVertexNormals()

  const foamMat = new THREE.MeshBasicMaterial({
    color: '#e6f4f8',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  })
  const foamStrip = new THREE.Mesh(foamGeo, foamMat)
  foamStrip.position.set(0, waterY + 0.08, RIM_Z - DEPTH * 0.82)
  grp.add(foamStrip)

  return { cliff: grp, foamStrip, foamMat }
}

/** Layered volcanic basalt sea stack (Motu islet) with wave-cut shelf & surf foam collar. */
export function createVolcanicSeaStack(
  palette: RapanuiPalette,
  radius: number,
  height: number,
  seed: number,
) {
  const stack = new THREE.Group()
  stack.name = 'rapanui-volcanic-sea-stack'

  const tiers: [number, number, number, number, number][] = [
    [radius * 1.15, height * 0.32, 0, 0, 0.18],
    [radius * 0.74, height * 0.76, radius * 0.14, -radius * 0.1, 0.32],
    [radius * 0.42, height, -radius * 0.22, radius * 0.16, 0.24],
  ]

  tiers.forEach(([r, h, ox, oz, roughness], idx) => {
    const geo = new THREE.CylinderGeometry(r * 0.28, r, h, 10, 4)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i)
      const vy = pos.getY(i)
      const vz = pos.getZ(i)
      const a = Math.atan2(vz, vx)
      const n =
        1 +
        Math.sin(a * 3 + seed + idx + vy * 0.35) * roughness +
        Math.cos(a * 5 - seed * 0.7 + vy * 0.2) * (roughness * 0.5)
      pos.setXYZ(i, vx * n, vy, vz * n)
    }
    geo.computeVertexNormals()
    const rock = new THREE.Mesh(geo, palette.basalt)
    rock.position.set(ox, h * 0.38, oz)
    stack.add(rock)
  })

  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.92, radius * 1.38, 20),
    new THREE.MeshBasicMaterial({
      color: '#e2f2f7',
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  )
  foamRing.rotation.x = -Math.PI / 2
  foamRing.position.y = 0.08
  stack.add(foamRing)

  return stack
}

/** Rapa Nui Hare Paenga boat-shaped stone house foundation ruin with curbstones & poro cobble apron. */
export function createHarePaengaRuin(palette: RapanuiPalette) {
  const ruin = new THREE.Group()
  ruin.name = 'rapanui-hare-paenga-ruin'

  const rx = 4.6
  const rz = 1.65
  const count = 16
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2
    // Leave small doorway gap facing front (+Z)
    if (Math.abs(a - Math.PI / 2) < 0.28) continue
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.42, 0.36), palette.basalt)
    stone.position.set(Math.cos(a) * rx, 0.16, Math.sin(a) * rz)
    stone.rotation.y = -a + Math.PI / 2
    ruin.add(stone)
  }

  // Interior depressed volcanic earth/tuff floor & poro cobble entrance apron
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 16), palette.tuff)
  floor.scale.set(rx * 0.88, 1, rz * 0.86)
  floor.position.y = 0.03
  ruin.add(floor)

  for (let p = -2; p <= 2; p += 1) {
    const cobble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), palette.basalt)
    cobble.scale.set(1.2, 0.45, 1.0)
    cobble.position.set(p * 0.56, 0.06, rz + 0.52 + (Math.abs(p) % 2) * 0.22)
    ruin.add(cobble)
  }

  return ruin
}

/** Carved Rapa Nui basalt petroglyph stele (Make-Make / Tangata Manu relief motif). */
export function createPetroglyphStele(palette: RapanuiPalette, height = 1.65) {
  const stele = new THREE.Group()
  stele.name = 'rapanui-petroglyph-stele'

  const slabShape = new THREE.Shape()
  slabShape.moveTo(-0.42, 0)
  slabShape.lineTo(0.44, 0)
  slabShape.lineTo(0.36, height * 0.78)
  slabShape.quadraticCurveTo(0.05, height * 1.04, -0.34, height * 0.84)
  slabShape.closePath()

  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  })
  slabGeo.translate(0, 0, -0.12)
  const slab = new THREE.Mesh(slabGeo, palette.basalt)
  stele.add(slab)

  // Raised Make-Make dual-eye & brow petroglyph relief on front face
  for (const side of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16), palette.tuff)
    ring.position.set(side * 0.14, height * 0.58, 0.15)
    stele.add(ring)
  }
  const noseBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.04), palette.tuff)
  noseBar.position.set(0, height * 0.54, 0.15)
  stele.add(noseBar)

  return stele
}

/** Foreground Tangata Manu (Birdman) volcanic stone fire altar circle + basalt torch steles. */
export function createBirdmanAltar(palette: RapanuiPalette, glowTex: THREE.Texture) {
  const altar = new THREE.Group()
  altar.name = 'rapanui-birdman-altar'
  const halos: THREE.Sprite[] = []
  const flames: THREE.Mesh[] = []

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.55, 16), palette.basalt)
  ring.position.y = 0.275
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.65, 12), palette.scoria)
  hearth.position.y = 0.55
  const centerFire = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), palette.flame)
  centerFire.position.y = 1.15
  const cHalo = makeGlowSprite(glowTex, '#ffb254', 7.5, 0.34)
  cHalo.position.y = 1.4
  altar.add(ring, hearth, centerFire, cHalo)
  flames.push(centerFire)
  halos.push(cHalo)

  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const stele = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.3, 0.45), palette.basalt)
    stele.position.set(Math.cos(a) * 3.1, 1.15, Math.sin(a) * 3.1)
    stele.rotation.y = -a
    const torch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), palette.flame)
    torch.position.set(Math.cos(a) * 3.1, 2.52, Math.sin(a) * 3.1)
    const halo = makeGlowSprite(glowTex, '#ffbe66', 4.2, 0.24)
    halo.position.copy(torch.position)
    altar.add(stele, torch, halo)
    flames.push(torch)
    halos.push(halo)
  }

  return { altar, flames, halos }
}

/** Rano Raraku Volcanic Tuff Crater Ridge strictly west of Ahu Tongariki (zero overlap with center platform or sea). */
export function createRanoRarakuQuarry(palette: RapanuiPalette, glowTex: THREE.Texture) {
  const quarry = new THREE.Group()
  quarry.name = 'horizon-mountains'
  quarry.userData.horizonVariant = 'rapanui'

  const WIDTH = 115
  const DEPTH = 105
  const CENTER_X = -102
  const CENTER_Z = -6
  const geo = new THREE.PlaneGeometry(WIDTH, DEPTH, 56, 48)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const col = new Float32Array(pos.count * 3)
  const grassCol = new THREE.Color('#445632')
  const tuffCol = new THREE.Color('#665c4a')
  const rimCol = new THREE.Color('#7d6f56')
  const cTmp = new THREE.Color()

  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i)
    const vz = pos.getZ(i)
    const fallX = Math.max(0, 1 - Math.pow(Math.abs(vx) / (WIDTH * 0.47), 2.2))
    const fallZ = Math.max(0, 1 - Math.pow(Math.abs(vz) / (DEPTH * 0.47), 2.2))

    const dCrater = Math.hypot(vx / 32, vz / 30)
    const mainPeak = Math.max(0, 1 - dCrater * 0.88) * 42
    const serration = Math.abs(Math.sin(vx * 0.08 + vz * 0.06)) * 8.5 + Math.abs(Math.cos(vx * 0.14 - vz * 0.11)) * 4.5
    const h = (mainPeak + serration * Math.max(0, 1 - dCrater)) * fallX * fallZ - (1 - fallX * fallZ) * 1.6
    pos.setY(i, h)

    if (h > 24) cTmp.copy(tuffCol).lerp(rimCol, Math.min(1, (h - 24) / 16))
    else cTmp.copy(grassCol).lerp(tuffCol, Math.max(0, Math.min(1, h / 24)))
    col[i * 3] = cTmp.r
    col[i * 3 + 1] = cTmp.g
    col[i * 3 + 2] = cTmp.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  const slopeMesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, flatShading: true }),
  )
  slopeMesh.position.set(CENTER_X, -0.3, CENTER_Z)
  quarry.add(slopeMesh)

  // Tilted half-buried sculpted Moai quarry heads emerging cleanly on the Rano Raraku east flank (x = -58..-72)
  for (const [qx, qy, qz, rx, rz, ry] of [
    [-58, 4.5, -18, -0.22, 0.14, 1.05],
    [-64, 8.2, -10, -0.16, -0.18, 0.85],
    [-56, 3.8, -2, 0.18, 0.12, 1.15],
    [-68, 10.5, -24, -0.24, 0.08, 0.92],
  ] as [number, number, number, number, number, number][]) {
    const { moai } = createMoaiStatue(palette, glowTex, 7.6, false)
    moai.position.set(qx, qy - 2.4, qz)
    moai.rotation.set(rx, ry, rz)
    quarry.add(moai)
  }

  return quarry
}
