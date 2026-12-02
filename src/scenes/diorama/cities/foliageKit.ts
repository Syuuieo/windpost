import * as THREE from 'three'
import { createMat } from '../materials'
import { applyPbrSet } from '../pbrMaterials'

export type RegionalSeatingStyle = 'mughal' | 'kyoto' | 'roman' | 'giza' | 'caucasus' | 'rapanui'

export type WindSwayPatch = THREE.Group & {
  update: (time: number) => void
}

function createRng(seed: number) {
  let s = (Math.floor(seed * 9301 + 49297) >>> 0) || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function enableGroupShadows(group: THREE.Object3D, cast = true, receive = true) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = cast
      obj.receiveShadow = receive
    }
  })
}

function createFeatheredFrondGeometry(): THREE.BufferGeometry {
  // Curved V-folded palm frond along +Z (0 -> 1.8m) with feathered side-notch taper
  const segs = 6
  const length = 1.85
  const positions: number[] = []
  const indices: number[] = []

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs
    const z = t * length
    const archY = Math.sin(t * Math.PI * 0.65) * 0.34 - t * t * 0.58
    const halfWidth = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.34 + 0.02
    const droop = halfWidth * 0.28

    // Left edge, midrib, right edge
    positions.push(-halfWidth, archY - droop, z)
    positions.push(0, archY, z)
    positions.push(halfWidth, archY - droop, z)

    if (i < segs) {
      const row = i * 3
      const next = (i + 1) * 3
      indices.push(row, next, row + 1)
      indices.push(row + 1, next, next + 1)
      indices.push(row + 1, next + 1, row + 2)
      indices.push(row + 2, next + 1, next + 2)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function createGrassTuftGeometry(): THREE.BufferGeometry {
  // 5 crossed & splayed tapered blades per tuft
  const positions: number[] = []
  const indices: number[] = []
  const bladeCount = 5

  for (let b = 0; b < bladeCount; b += 1) {
    const angle = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.25
    const lean = 0.09 + (b % 3) * 0.035
    const h = 0.26 + (b % 3) * 0.06
    const w = 0.034
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const ox = cos * 0.03
    const oz = sin * 0.03
    const px = -sin * w
    const pz = cos * w

    const baseIdx = b * 5
    // Base left/right
    positions.push(ox - px, 0, oz - pz)
    positions.push(ox + px, 0, oz + pz)
    // Mid left/right
    positions.push(ox + cos * lean * 0.45 - px * 0.55, h * 0.52, oz + sin * lean * 0.45 - pz * 0.55)
    positions.push(ox + cos * lean * 0.45 + px * 0.55, h * 0.52, oz + sin * lean * 0.45 + pz * 0.55)
    // Tip
    positions.push(ox + cos * lean, h, oz + sin * lean)

    indices.push(baseIdx, baseIdx + 1, baseIdx + 2)
    indices.push(baseIdx + 1, baseIdx + 3, baseIdx + 2)
    indices.push(baseIdx + 2, baseIdx + 3, baseIdx + 4)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/**
 * Builds a slender layered Mediterranean/Mughal cypress tree using an InstancedMesh for foliage whorls.
 */
export function createLayeredCypress(height = 6.5, seed = 1): THREE.Group {
  const rand = createRng(seed)
  const group = new THREE.Group()
  group.name = 'layered-cypress'

  const s = height / 6.5
  const trunkMat = createMat('#4d3a2c', { roughness: 0.9 })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.14 * s, height * 0.28, 7), trunkMat)
  trunk.position.y = height * 0.14
  group.add(trunk)

  const tierCount = 10
  const whorlGeo = new THREE.ConeGeometry(0.55 * s, 1.05 * s, 8)
  const foliageMat = createMat('#ffffff', { roughness: 0.88, metalness: 0.02 })
  const whorls = new THREE.InstancedMesh(whorlGeo, foliageMat, tierCount)

  const dummy = new THREE.Object3D()
  const palette = ['#214229', '#294f32', '#315c3a', '#396942']
  const color = new THREE.Color()

  for (let i = 0; i < tierCount; i += 1) {
    const t = i / (tierCount - 1)
    const y = height * (0.19 + t * 0.74)
    const radiusScale = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.88 + 0.22) * (1.05 - t * 0.45)
    const heightScale = 1.15 - t * 0.35

    dummy.position.set((rand() - 0.5) * 0.08 * s, y, (rand() - 0.5) * 0.08 * s)
    dummy.rotation.set((rand() - 0.5) * 0.09, rand() * Math.PI * 2, (rand() - 0.5) * 0.09)
    dummy.scale.set(
      Math.max(0.24, radiusScale) * (0.9 + rand() * 0.2),
      heightScale,
      Math.max(0.24, radiusScale) * (0.9 + rand() * 0.2),
    )
    dummy.updateMatrix()
    whorls.setMatrixAt(i, dummy.matrix)

    const colHex = palette[Math.min(palette.length - 1, Math.floor(t * palette.length))]
    color.set(colHex)
    whorls.setColorAt(i, color)
  }

  whorls.instanceMatrix.needsUpdate = true
  if (whorls.instanceColor) whorls.instanceColor.needsUpdate = true
  group.add(whorls)

  enableGroupShadows(group, true, true)
  return group
}

/**
 * Builds a layered mountain cedar/spruce with optional snow-laden bough cushions.
 */
export function createLayeredCedar(height = 7.5, snowy = false, seed = 1): THREE.Group {
  const rand = createRng(seed)
  const group = new THREE.Group()
  group.name = snowy ? 'layered-cedar-snowy' : 'layered-cedar'

  const s = height / 7.5
  const trunkMat = createMat('#473326', { roughness: 0.92 })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.22 * s, height * 0.84, 8), trunkMat)
  trunk.position.y = height * 0.42
  group.add(trunk)

  const tierCount = 6
  const padsPerTier = 3
  const totalPads = tierCount * padsPerTier
  const padGeo = new THREE.ConeGeometry(1.0 * s, 0.72 * s, 7)
  const foliageMat = createMat('#ffffff', { roughness: 0.88, metalness: 0.02 })
  const pads = new THREE.InstancedMesh(padGeo, foliageMat, totalPads)

  const snowGeo = new THREE.ConeGeometry(0.92 * s, 0.26 * s, 7)
  const snowMat = createMat('#eaf2f8', { roughness: 0.92, metalness: 0.01 })
  const snowPads = snowy ? new THREE.InstancedMesh(snowGeo, snowMat, totalPads) : null

  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  const needleColors = ['#1c3828', '#234531', '#2c533b']
  let idx = 0

  for (let tier = 0; tier < tierCount; tier += 1) {
    const t = tier / (tierCount - 1)
    const y = height * (0.24 + t * 0.7)
    const tierSpread = (1 - t * 0.72) * 1.45 * s

    for (let p = 0; p < padsPerTier; p += 1) {
      const ang = (p / padsPerTier) * Math.PI * 2 + tier * 0.85 + rand() * 0.4
      const offR = tier < tierCount - 1 ? tierSpread * 0.26 : 0.04 * s
      const px = Math.cos(ang) * offR
      const pz = Math.sin(ang) * offR
      const sc = tierSpread * (0.85 + rand() * 0.24)

      dummy.position.set(px, y + (rand() - 0.5) * 0.08 * s, pz)
      dummy.rotation.set((rand() - 0.5) * 0.14, ang, (rand() - 0.5) * 0.14)
      dummy.scale.set(sc, 0.9 + (1 - t) * 0.35, sc)
      dummy.updateMatrix()
      pads.setMatrixAt(idx, dummy.matrix)

      color.set(needleColors[(tier + p) % needleColors.length])
      pads.setColorAt(idx, color)

      if (snowPads) {
        dummy.position.y += 0.22 * s * (1 - t * 0.3)
        dummy.scale.set(sc * 0.92, 0.85, sc * 0.92)
        dummy.updateMatrix()
        snowPads.setMatrixAt(idx, dummy.matrix)
      }

      idx += 1
    }
  }

  pads.instanceMatrix.needsUpdate = true
  if (pads.instanceColor) pads.instanceColor.needsUpdate = true
  group.add(pads)

  if (snowPads) {
    snowPads.instanceMatrix.needsUpdate = true
    group.add(snowPads)
  }

  enableGroupShadows(group, true, true)
  return group
}

/**
 * Builds a waterfront weeping willow with gnarled limbs, crown canopy, and cascading frond curtains.
 */
export function createWeepingWillow(scale = 1, seed = 1): THREE.Group {
  const rand = createRng(seed)
  const group = new THREE.Group()
  group.name = 'weeping-willow'

  const barkMat = createMat('#4f3c2d', { roughness: 0.92 })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.3 * scale, 2.2 * scale, 8), barkMat)
  trunk.position.set(0, 1.08 * scale, 0)
  trunk.rotation.z = (rand() - 0.5) * 0.14
  group.add(trunk)

  const branchCount = 4
  for (let b = 0; b < branchCount; b += 1) {
    const ang = (b / branchCount) * Math.PI * 2 + rand() * 0.4
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * scale, 0.13 * scale, 1.8 * scale, 6), barkMat)
    limb.position.set(Math.cos(ang) * 0.55 * scale, 2.35 * scale, Math.sin(ang) * 0.55 * scale)
    limb.rotation.set(Math.sin(ang) * 0.55, ang, -Math.cos(ang) * 0.55)
    group.add(limb)
  }

  const crownCount = 10
  const crownGeo = new THREE.IcosahedronGeometry(0.82 * scale, 1)
  const crownMat = createMat('#ffffff', { roughness: 0.86 })
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, crownCount)
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  const crownPalette = ['#4b753d', '#588547', '#659450']

  for (let i = 0; i < crownCount; i += 1) {
    const ang = (i / crownCount) * Math.PI * 2 + rand() * 0.35
    const r = (i === 0 ? 0.15 : 0.75 + rand() * 0.75) * scale
    dummy.position.set(Math.cos(ang) * r, (2.9 + rand() * 0.65) * scale, Math.sin(ang) * r)
    dummy.rotation.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4)
    dummy.scale.set(1.0 + rand() * 0.35, 0.68 + rand() * 0.22, 1.0 + rand() * 0.35)
    dummy.updateMatrix()
    crowns.setMatrixAt(i, dummy.matrix)
    color.set(crownPalette[i % crownPalette.length])
    crowns.setColorAt(i, color)
  }
  crowns.instanceMatrix.needsUpdate = true
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true
  group.add(crowns)

  // Cascading weeping curtains around the outer perimeter
  const strandCount = 30
  const strandGeo = new THREE.CylinderGeometry(0.022 * scale, 0.045 * scale, 1, 4)
  const strandMat = createMat('#ffffff', { roughness: 0.84 })
  const strands = new THREE.InstancedMesh(strandGeo, strandMat, strandCount)
  const strandPalette = ['#618f49', '#709e54', '#7eab5e']

  for (let i = 0; i < strandCount; i += 1) {
    const ang = (i / strandCount) * Math.PI * 2 + (rand() - 0.5) * 0.18
    const r = (1.15 + rand() * 0.75) * scale
    const len = (1.45 + rand() * 1.15) * scale
    const topY = (2.85 + rand() * 0.45) * scale
    dummy.position.set(Math.cos(ang) * r, topY - len * 0.5, Math.sin(ang) * r)
    dummy.rotation.set(Math.sin(ang) * 0.06, ang, -Math.cos(ang) * 0.06)
    dummy.scale.set(1, len, 1)
    dummy.updateMatrix()
    strands.setMatrixAt(i, dummy.matrix)
    color.set(strandPalette[i % strandPalette.length])
    strands.setColorAt(i, color)
  }
  strands.instanceMatrix.needsUpdate = true
  if (strands.instanceColor) strands.instanceColor.needsUpdate = true
  group.add(strands)

  enableGroupShadows(group, true, true)
  return group
}

/**
 * Builds a sculpted Kyoto/Paris cherry-blossom sakura tree with cloud-like petal puffs.
 */
export function createSakuraCluster(scale = 1, seed = 1): THREE.Group {
  const rand = createRng(seed)
  const group = new THREE.Group()
  group.name = 'sakura-cluster'

  const barkMat = createMat('#3d2b28', { roughness: 0.9 })
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.22 * scale, 1.9 * scale, 8), barkMat)
  trunk.position.y = 0.95 * scale
  trunk.rotation.z = (rand() - 0.5) * 0.14
  group.add(trunk)

  for (let b = 0; b < 3; b += 1) {
    const ang = (b / 3) * Math.PI * 2 + rand() * 0.5
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * scale, 0.1 * scale, 1.5 * scale, 6), barkMat)
    branch.position.set(Math.cos(ang) * 0.52 * scale, 2.0 * scale, Math.sin(ang) * 0.52 * scale)
    branch.rotation.set(Math.sin(ang) * 0.65, ang, -Math.cos(ang) * 0.65)
    group.add(branch)
  }

  const puffCount = 18
  const puffGeo = new THREE.IcosahedronGeometry(0.62 * scale, 1)
  const blossomMat = createMat('#ffffff', {
    roughness: 0.84,
    emissive: '#ffd5e2',
    emissiveIntensity: 0.08,
  })
  const puffs = new THREE.InstancedMesh(puffGeo, blossomMat, puffCount)
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  const petalPalette = ['#f8c6d4', '#fcdbe5', '#f2a9bf', '#fff0f5']

  for (let i = 0; i < puffCount; i += 1) {
    const ang = (i / puffCount) * Math.PI * 2 + rand() * 0.45
    const r = (i < 3 ? 0.25 : 0.68 + rand() * 0.95) * scale
    const y = (2.35 + (i < 3 ? 0.55 : rand() * 0.85)) * scale
    const s = 0.72 + rand() * 0.48
    dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r)
    dummy.rotation.set(rand() * 0.5, rand() * Math.PI, rand() * 0.5)
    dummy.scale.set(s, s * 0.72, s)
    dummy.updateMatrix()
    puffs.setMatrixAt(i, dummy.matrix)
    color.set(petalPalette[i % petalPalette.length])
    puffs.setColorAt(i, color)
  }
  puffs.instanceMatrix.needsUpdate = true
  if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true
  group.add(puffs)

  enableGroupShadows(group, true, true)
  return group
}

/**
 * Builds a curved segmented palm tree with V-folded feathered InstancedMesh fronds.
 */
export function createFeatheredPalm(height = 6.2, seed = 1): THREE.Group {
  const rand = createRng(seed)
  const group = new THREE.Group()
  group.name = 'feathered-palm'

  const s = height / 6.2
  const trunkMat = createMat('#6e553f', { roughness: 0.92 })
  const segCount = 8
  const leanAng = rand() * Math.PI * 2
  const leanAmt = (0.45 + rand() * 0.45) * s
  let topPos = new THREE.Vector3(0, 0, 0)

  for (let i = 0; i < segCount; i += 1) {
    const t0 = i / segCount
    const t1 = (i + 1) / segCount
    const y0 = t0 * height
    const y1 = t1 * height
    const curve0 = t0 * t0 * leanAmt
    const curve1 = t1 * t1 * leanAmt
    const p0 = new THREE.Vector3(Math.cos(leanAng) * curve0, y0, Math.sin(leanAng) * curve0)
    const p1 = new THREE.Vector3(Math.cos(leanAng) * curve1, y1, Math.sin(leanAng) * curve1)
    const dir = p1.clone().sub(p0)
    const segLen = dir.length()

    const rBot = (0.21 - t0 * 0.08) * s
    const rTop = (0.21 - t1 * 0.08) * s
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segLen * 1.04, 7), trunkMat)
    seg.position.copy(p0).add(p1).multiplyScalar(0.5)
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
    group.add(seg)
    topPos = p1
  }

  // Coconut cluster under crown
  const nutMat = createMat('#4a3524', { roughness: 0.85 })
  const nutGeo = new THREE.SphereGeometry(0.12 * s, 6, 5)
  for (let n = 0; n < 3; n += 1) {
    const na = (n / 3) * Math.PI * 2 + rand() * 0.5
    const nut = new THREE.Mesh(nutGeo, nutMat)
    nut.position.set(
      topPos.x + Math.cos(na) * 0.14 * s,
      topPos.y - 0.12 * s,
      topPos.z + Math.sin(na) * 0.14 * s,
    )
    group.add(nut)
  }

  // Feathered fronds
  const frondCount = 10
  const frondGeo = createFeatheredFrondGeometry()
  const frondMat = createMat('#ffffff', { roughness: 0.8, side: THREE.DoubleSide })
  const fronds = new THREE.InstancedMesh(frondGeo, frondMat, frondCount)
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  const frondPalette = ['#3b6a32', '#497c3b', '#568c43']

  for (let i = 0; i < frondCount; i += 1) {
    const upper = i >= 6
    const yaw = (i / frondCount) * Math.PI * 2 + (rand() - 0.5) * 0.25
    const pitch = upper ? -0.35 - rand() * 0.2 : 0.05 + rand() * 0.22
    const fScale = s * (upper ? 0.85 : 1.05) * (0.92 + rand() * 0.16)

    dummy.position.copy(topPos)
    dummy.rotation.set(pitch, yaw, (rand() - 0.5) * 0.15, 'YXZ')
    dummy.scale.set(fScale, fScale, fScale)
    dummy.updateMatrix()
    fronds.setMatrixAt(i, dummy.matrix)
    color.set(frondPalette[i % frondPalette.length])
    fronds.setColorAt(i, color)
  }
  fronds.instanceMatrix.needsUpdate = true
  if (fronds.instanceColor) fronds.instanceColor.needsUpdate = true
  group.add(fronds)

  enableGroupShadows(group, true, true)
  return group
}

/**
 * Builds an InstancedMesh tussock grass patch with subtle GPU vertex wind sway.
 */
export function createTussockGrassPatch(count = 40, radius = 4, seed = 1): WindSwayPatch {
  const rand = createRng(seed)
  const group = new THREE.Group() as WindSwayPatch
  group.name = 'tussock-grass-patch'

  const windTime = { value: 0 }
  const tuftGeo = createGrassTuftGeometry()
  const grassMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  })
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTime
    shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float swayPhase = uWindTime * 1.9 + instanceMatrix[3][0] * 0.75 + instanceMatrix[3][2] * 0.55;
      #else
        float swayPhase = uWindTime * 1.9;
      #endif
      float heightFactor = max(0.0, position.y) * 2.2;
      transformed.x += sin(swayPhase) * 0.045 * heightFactor;
      transformed.z += cos(swayPhase * 0.85) * 0.032 * heightFactor;`,
    )
  }

  const safeCount = Math.max(1, count)
  const mesh = new THREE.InstancedMesh(tuftGeo, grassMat, safeCount)
  mesh.castShadow = false
  mesh.receiveShadow = true

  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  const palette = ['#486b35', '#5a7c3d', '#6b8a44', '#78914b']

  for (let i = 0; i < safeCount; i += 1) {
    const r = Math.sqrt(rand()) * radius
    const theta = rand() * Math.PI * 2
    const sc = 0.72 + rand() * 0.65
    dummy.position.set(Math.cos(theta) * r, 0, Math.sin(theta) * r)
    dummy.rotation.set(0, rand() * Math.PI * 2, 0)
    dummy.scale.set(sc, sc * (0.85 + rand() * 0.4), sc)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)

    color.set(palette[Math.floor(rand() * palette.length)])
    mesh.setColorAt(i, color)
  }

  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  group.add(mesh)

  const update = (time: number) => {
    windTime.value = time
  }
  group.update = update
  group.userData.update = update

  return group
}

/**
 * Builds a culturally authentic low-poly sculpted seating prop for each region.
 */
export function createRegionalSeating(style: RegionalSeatingStyle): THREE.Group {
  const group = new THREE.Group()
  group.name = `regional-seating-${style}`

  if (style === 'mughal') {
    const marbleMat = createMat('#ede6da', { roughness: 0.55, metalness: 0.04 })
    applyPbrSet(marbleMat, 'limestone', 1, 1, { useDiffuse: false, normalScale: 0.25 })
    const trimMat = createMat('#d4c6b0', { roughness: 0.65 })

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.62), marbleMat)
    seat.position.y = 0.44
    const apron = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.52), trimMat)
    apron.position.y = 0.36
    group.add(seat, apron)

    for (const sx of [-0.74, 0.74]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.34, 8), marbleMat)
      leg.position.set(sx, 0.17, 0)
      const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.56, 10), trimMat)
      bolster.rotation.x = Math.PI / 2
      bolster.position.set(sx * 1.15, 0.56, 0)
      group.add(leg, bolster)
    }
  } else if (style === 'kyoto') {
    const hinokiMat = createMat('#8b6543', { roughness: 0.78 })
    const darkWoodMat = createMat('#573d28', { roughness: 0.84 })

    for (let s = 0; s < 4; s += 1) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.055, 0.11), hinokiMat)
      slat.position.set(0, 0.43, -0.195 + s * 0.13)
      group.add(slat)
    }
    const stretcher = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.07), darkWoodMat)
    stretcher.position.y = 0.18
    group.add(stretcher)

    for (const sx of [-0.68, 0.68]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.46), darkWoodMat)
      leg.position.set(sx, 0.2, 0)
      group.add(leg)
    }
  } else if (style === 'roman') {
    const travertineMat = createMat('#cfc3ad', { roughness: 0.85 })
    applyPbrSet(travertineMat, 'limestone', 1, 1, { useDiffuse: false, normalScale: 0.45 })

    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.11, 0.64), travertineMat)
    seat.position.y = 0.46
    const molding = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.05, 0.7), travertineMat)
    molding.position.y = 0.51
    group.add(seat, molding)

    for (const sx of [-0.75, 0.75]) {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.56), travertineMat)
      plinth.position.set(sx, 0.04, 0)
      const support = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.48), travertineMat)
      support.position.set(sx, 0.25, 0)
      group.add(plinth, support)
    }
  } else if (style === 'giza') {
    const sandstoneMat = createMat('#d4b483', { roughness: 0.92 })
    const trimMat = createMat('#b89460', { roughness: 0.9 })

    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 0.6), sandstoneMat)
    slab.position.y = 0.44
    group.add(slab)

    for (const sx of [-0.72, 0.72]) {
      const block = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.38, 4), trimMat)
      block.rotation.y = Math.PI / 4
      block.position.set(sx, 0.19, 0)
      group.add(block)
    }
  } else if (style === 'caucasus') {
    const basaltMat = createMat('#484c52', { roughness: 0.88 })
    const walnutMat = createMat('#6a4c36', { roughness: 0.82 })

    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 0.54), walnutMat)
    plank.position.y = 0.45
    group.add(plank)

    for (const sx of [-0.7, 0.7]) {
      const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.4, 0.5), basaltMat)
      stoneBase.position.set(sx, 0.2, 0)
      group.add(stoneBase)
    }
  } else {
    // 'rapanui': volcanic scoria/tuff stones supporting a weathered slab
    const scoriaMat = createMat('#584a45', { roughness: 0.94 })
    const tuffMat = createMat('#7a6b62', { roughness: 0.92 })

    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.13, 0.58), tuffMat)
    slab.position.y = 0.43
    group.add(slab)

    for (const sx of [-0.68, 0.68]) {
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.37, 6), scoriaMat)
      stone.position.set(sx, 0.185, 0)
      group.add(stone)
    }
  }

  enableGroupShadows(group, true, true)
  return group
}
