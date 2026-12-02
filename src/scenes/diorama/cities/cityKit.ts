import * as THREE from 'three'
import { createMat, makeGlowSprite } from '../materials'
import { applyPbrSet } from '../pbrMaterials'
import type { DioramaBuilderCtx, DioramaTextures } from '../types'

export type CityRailStyle = 'iron' | 'stone' | 'timber'
export type CityLampStyle = 'shanghai' | 'paris' | 'iceland' | 'dali' | 'harbin'
export type CityTuple = [number, number, number]

export interface CityRailSegment {
  from: CityTuple
  to: CityTuple
}

export interface CityBuildingSpec {
  pos: CityTuple
  size: CityTuple
  rotation?: number
  roof?: 'mansard' | 'gable' | 'flat'
  windows?: number
}

const UP = new THREE.Vector3(0, 1, 0)

function orientAlong(object: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  const direction = to.clone().sub(from)
  object.position.copy(from).add(to).multiplyScalar(0.5)
  object.quaternion.setFromUnitVectors(UP, direction.clone().normalize())
  return direction.length()
}

export function createCityPbrMaterials(textures: DioramaTextures) {
  const granite = createMat('#6f7477', {
    roughness: 0.82,
    metalness: 0.04,
    bumpMap: textures.darkStoneTex,
    bumpScale: 0.045,
  })
  const wood = createMat('#806046', {
    roughness: 0.8,
    bumpMap: textures.weatheredWoodTex,
    bumpScale: 0.055,
  })
  const stone = createMat('#b8ad99', {
    roughness: 0.9,
    bumpMap: textures.plasterBump,
    bumpScale: 0.04,
  })
  const brick = createMat('#a85f52', {
    map: textures.brickTex,
    bumpMap: textures.brickBump,
    bumpScale: 0.05,
    roughness: 0.88,
  })
  const iron = createMat('#252d34', { roughness: 0.42, metalness: 0.72 })
  const brass = createMat('#b58b4d', { roughness: 0.32, metalness: 0.78 })
  const glass = createMat('#ffdca1', {
    emissive: '#ffb85c',
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.12,
  })
  const snow = createMat('#e8f1f7', { roughness: 0.92 })

  const addWeatherHook = (ctx: DioramaBuilderCtx) => {
    ctx.addWeatherHook?.((weather, rainIntensity) => {
      const wet = weather === 'rain' ? Math.max(0.25, rainIntensity) : 0
      granite.roughness = 0.82 - wet * 0.46
      wood.roughness = 0.8 - wet * 0.28
      stone.roughness = 0.9 - wet * 0.32
      glass.roughness = 0.18 - wet * 0.08
    })
  }

  return { granite, wood, stone, brick, iron, brass, glass, snow, addWeatherHook }
}

const STONE_RAIL_HEIGHT = 0.78

function createStoneBalusterGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.056, 0.038),
    new THREE.Vector2(0.04, 0.068),
    new THREE.Vector2(0.06, 0.15),
    new THREE.Vector2(0.054, 0.23),
    new THREE.Vector2(0.032, 0.35),
    new THREE.Vector2(0.036, 0.4),
    new THREE.Vector2(0.052, 0.43),
    new THREE.Vector2(0.052, 0.48),
  ]
  return new THREE.LatheGeometry(pts, 10)
}

function createBeveledCapGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-0.115, 0)
  shape.lineTo(0.115, 0)
  shape.lineTo(0.115, 0.045)
  shape.lineTo(0.072, 0.1)
  shape.lineTo(-0.072, 0.1)
  shape.lineTo(-0.115, 0.045)
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })
  geo.translate(0, 0, -0.5)
  return geo
}

function buildStoneBalustrade(
  group: THREE.Group,
  segments: readonly CityRailSegment[],
) {
  const stoneMat = createMat('#bcb29f', { roughness: 0.86, metalness: 0.03 })
  applyPbrSet(stoneMat, 'limestone', 1, 1, { useDiffuse: false, normalScale: 0.45 })

  const capMat = createMat('#cbc1ae', { roughness: 0.82, metalness: 0.03 })
  applyPbrSet(capMat, 'limestone', 1.4, 1, { useDiffuse: false, normalScale: 0.35 })

  const plinthGeo = new THREE.BoxGeometry(0.24, 0.11, 1)
  const plinthStepGeo = new THREE.BoxGeometry(0.18, 0.05, 1)
  const underRailGeo = new THREE.BoxGeometry(0.16, 0.04, 1)
  const capRailGeo = createBeveledCapGeometry()
  const balusterGeo = createStoneBalusterGeometry()

  const pierBaseGeo = new THREE.BoxGeometry(0.28, 0.14, 0.28)
  const pierShaftGeo = new THREE.BoxGeometry(0.21, 0.54, 0.21)
  const pierCapGeo = new THREE.BoxGeometry(0.28, 0.08, 0.28)
  const finialCollarGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.05, 10)
  const finialOrbGeo = new THREE.SphereGeometry(0.072, 12, 10)

  const balusterMatrices: THREE.Matrix4[] = []
  const pierPositions: Array<{ pos: THREE.Vector3; isCorner: boolean }> = []
  const dummy = new THREE.Object3D()

  const addPier = (pos: THREE.Vector3, isCorner: boolean) => {
    for (const existing of pierPositions) {
      if (existing.pos.distanceToSquared(pos) < 0.01) {
        if (isCorner) existing.isCorner = true
        return
      }
    }
    pierPositions.push({ pos: pos.clone(), isCorner })
  }

  for (const segment of segments) {
    const from = new THREE.Vector3(...segment.from)
    const to = new THREE.Vector3(...segment.to)
    const delta = to.clone().sub(from)
    const length = delta.length()
    if (length < 0.05) continue

    const yaw = Math.atan2(delta.x, delta.z)
    const mid = from.clone().add(to).multiplyScalar(0.5)

    // Molded two-tier stone plinth
    const plinth = new THREE.Mesh(plinthGeo, stoneMat)
    plinth.position.set(mid.x, mid.y + 0.055, mid.z)
    plinth.rotation.y = yaw
    plinth.scale.z = length
    plinth.castShadow = true
    plinth.receiveShadow = true
    group.add(plinth)

    const plinthStep = new THREE.Mesh(plinthStepGeo, stoneMat)
    plinthStep.position.set(mid.x, mid.y + 0.135, mid.z)
    plinthStep.rotation.y = yaw
    plinthStep.scale.z = length
    plinthStep.castShadow = true
    plinthStep.receiveShadow = true
    group.add(plinthStep)

    // Under-rail fascia + beveled cap rail (top at 0.78m)
    const underRail = new THREE.Mesh(underRailGeo, stoneMat)
    underRail.position.set(mid.x, mid.y + 0.66, mid.z)
    underRail.rotation.y = yaw
    underRail.scale.z = length
    underRail.castShadow = true
    underRail.receiveShadow = true
    group.add(underRail)

    const capRail = new THREE.Mesh(capRailGeo, capMat)
    capRail.position.set(mid.x, mid.y + STONE_RAIL_HEIGHT - 0.1, mid.z)
    capRail.rotation.y = yaw
    capRail.scale.z = length
    capRail.castShadow = true
    capRail.receiveShadow = true
    group.add(capRail)

    // Corner piers & intermediate piers on long runs
    addPier(from, true)
    addPier(to, true)
    const spanCount = Math.max(1, Math.round(length / 3.4))
    for (let s = 1; s < spanCount; s += 1) {
      addPier(from.clone().lerp(to, s / spanCount), false)
    }

    // Turned/tapered balusters inset from pier centers
    const inset = Math.min(0.24, length * 0.18)
    const usable = length - inset * 2
    if (usable > 0.18) {
      const count = Math.max(1, Math.round(usable / 0.36))
      for (let i = 0; i < count; i += 1) {
        const t = (inset + ((i + 0.5) / count) * usable) / length
        const p = from.clone().lerp(to, t)
        dummy.position.set(p.x, p.y + 0.16, p.z)
        dummy.rotation.set(0, yaw, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        balusterMatrices.push(dummy.matrix.clone())
      }
    }
  }

  if (balusterMatrices.length > 0) {
    const balusters = new THREE.InstancedMesh(balusterGeo, stoneMat, balusterMatrices.length)
    balusters.castShadow = true
    balusters.receiveShadow = true
    balusterMatrices.forEach((m, idx) => balusters.setMatrixAt(idx, m))
    balusters.instanceMatrix.needsUpdate = true
    group.add(balusters)
  }

  for (const { pos, isCorner } of pierPositions) {
    const pier = new THREE.Group()
    pier.position.copy(pos)

    const base = new THREE.Mesh(pierBaseGeo, stoneMat)
    base.position.y = 0.07
    base.castShadow = true
    base.receiveShadow = true

    const shaft = new THREE.Mesh(pierShaftGeo, stoneMat)
    shaft.position.y = 0.41
    shaft.castShadow = true
    shaft.receiveShadow = true

    const cap = new THREE.Mesh(pierCapGeo, capMat)
    cap.position.y = 0.72
    cap.castShadow = true
    cap.receiveShadow = true

    pier.add(base, shaft, cap)

    if (isCorner) {
      const collar = new THREE.Mesh(finialCollarGeo, capMat)
      collar.position.y = 0.785
      collar.castShadow = true
      const orb = new THREE.Mesh(finialOrbGeo, capMat)
      orb.position.y = 0.87
      orb.castShadow = true
      pier.add(collar, orb)
    }

    group.add(pier)
  }
}

export function buildContinuousRailing(
  parent: THREE.Object3D,
  segments: readonly CityRailSegment[],
  style: CityRailStyle,
) {
  const group = new THREE.Group()
  group.name = `continuous-railing-${style}`

  if (style === 'stone') {
    buildStoneBalustrade(group, segments)
    parent.add(group)
    return group
  }

  const material = createMat(style === 'timber' ? '#6c503b' : '#27313a', {
    roughness: 0.58,
    metalness: style === 'iron' ? 0.68 : 0.02,
  })
  const capMaterial = style === 'iron'
    ? createMat('#b18b4f', { roughness: 0.34, metalness: 0.76 })
    : material
  const thickness = style === 'timber' ? 0.1 : 0.055
  const height = 1.05

  for (const segment of segments) {
    const from = new THREE.Vector3(...segment.from)
    const to = new THREE.Vector3(...segment.to)
    const length = from.distanceTo(to)
    if (length < 0.01) continue
    const postCount = Math.max(1, Math.ceil(length / 1.35))
    for (let i = 0; i <= postCount; i += 1) {
      const t = i / postCount
      const base = from.clone().lerp(to, t)
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(thickness * 0.72, thickness, height, 8),
        material,
      )
      post.position.copy(base)
      post.position.y += height / 2
      post.castShadow = true
      post.receiveShadow = true
      group.add(post)
      if (style === 'iron') {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(thickness * 1.25, 8, 6), capMaterial)
        cap.position.copy(post.position)
        cap.position.y += height / 2
        group.add(cap)
      }
    }
    for (const y of style === 'iron' ? [height * 0.52, height] : [height]) {
      const railFrom = from.clone()
      const railTo = to.clone()
      railFrom.y += y
      railTo.y += y
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(thickness * 0.62, thickness * 0.62, 1, 8),
        y === height ? capMaterial : material,
      )
      const railLength = orientAlong(rail, railFrom, railTo)
      rail.scale.y = railLength
      rail.castShadow = true
      group.add(rail)
    }
  }

  parent.add(group)
  return group
}

export function buildStreetLampRow(
  parent: THREE.Object3D,
  textures: DioramaTextures,
  positions: readonly CityTuple[],
  style: CityLampStyle,
) {
  const group = new THREE.Group()
  group.name = `street-lamps-${style}`
  const poleMat = createMat(style === 'dali' ? '#5c4433' : '#26313a', {
    roughness: 0.48,
    metalness: style === 'dali' ? 0.05 : 0.66,
  })
  const lampMat = createMat('#ffe0a6', {
    emissive: '#ffb85c',
    emissiveIntensity: 0.85,
    roughness: 0.25,
    transparent: true,
    opacity: 0.92,
  })
  const height = style === 'paris' ? 4.2 : style === 'harbin' ? 3.8 : style === 'iceland' ? 3.6 : 4

  positions.forEach(([x, y, z]) => {
    const lamp = new THREE.Group()
    lamp.position.set(x, y, z)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, height, 10), poleMat)
    pole.position.y = height / 2
    lamp.add(pole)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.28, 10), poleMat)
    base.position.y = 0.14
    lamp.add(base)

    if (style === 'paris') {
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), poleMat)
        arm.rotation.z = Math.PI / 2
        arm.position.set(side * 0.26, height - 0.15, 0)
        const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.3, 6), lampMat)
        lantern.position.set(side * 0.52, height + 0.05, 0)
        lamp.add(arm, lantern)
      }
    } else if (style === 'harbin') {
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), poleMat)
      crossbar.rotation.z = Math.PI / 2
      crossbar.position.y = height - 0.1
      lamp.add(crossbar)
      for (const side of [-1, 1]) {
        const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.28, 6), lampMat)
        lantern.position.set(side * 0.48, height + 0.02, 0)
        lamp.add(lantern)
      }
    } else if (style === 'dali') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.42), poleMat)
      frame.position.y = height
      const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 12), lampMat)
      paper.position.y = height
      lamp.add(frame, paper)
    } else {
      const lantern = new THREE.Mesh(
        style === 'shanghai'
          ? new THREE.CylinderGeometry(0.13, 0.17, 0.34, 6)
          : new THREE.CylinderGeometry(0.12, 0.16, 0.32, 8),
        lampMat,
      )
      lantern.position.y = height
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), poleMat)
      roof.position.y = height + 0.24
      lamp.add(lantern, roof)
    }

    const glow = makeGlowSprite(textures.glowHalo, '#ffd18a', style === 'paris' ? 1.1 : 0.85, 0.22)
    glow.position.y = height + 0.05
    const light = new THREE.PointLight('#ffc477', 2.2, 8, 2)
    light.position.y = height
    lamp.add(glow, light)
    group.add(lamp)
  })

  parent.add(group)
  return group
}

export function createPerimeterFacadeTextures() {
  if (typeof document === 'undefined') return null
  const cCanvas = document.createElement('canvas')
  cCanvas.width = 256
  cCanvas.height = 256
  const eCanvas = document.createElement('canvas')
  eCanvas.width = 256
  eCanvas.height = 256
  const cCtx = cCanvas.getContext('2d')!
  const eCtx = eCanvas.getContext('2d')!

  cCtx.fillStyle = '#cfc3af'
  cCtx.fillRect(0, 0, 256, 256)
  eCtx.fillStyle = '#000000'
  eCtx.fillRect(0, 0, 256, 256)

  for (let y = 0; y < 256; y += 24) {
    cCtx.fillStyle = 'rgba(90, 78, 65, 0.2)'
    cCtx.fillRect(0, y, 256, 2)
  }

  const cols = 4
  const rows = 4
  const cw = 256 / cols
  const rh = 256 / rows
  for (let r = 0; r < rows; r += 1) {
    cCtx.fillStyle = '#ded4c2'
    cCtx.fillRect(0, r * rh, 256, 6)
    for (let c = 0; c < cols; c += 1) {
      const wx = c * cw + 14
      const wy = r * rh + 14
      const ww = 36
      const wh = 42
      const lit = ((r * 5 + c * 11) % 4) !== 0
      cCtx.fillStyle = '#e5dccb'
      cCtx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6)
      cCtx.fillStyle = lit ? '#ffd188' : '#252c38'
      cCtx.fillRect(wx, wy, ww, wh)
      if (lit) {
        eCtx.fillStyle = '#ffbe66'
        eCtx.fillRect(wx, wy, ww, wh)
      }
      cCtx.fillStyle = '#24262b'
      cCtx.fillRect(wx + ww / 2 - 1, wy, 2, wh)
      cCtx.fillRect(wx, wy + wh * 0.48, ww, 2)
      eCtx.fillStyle = '#181410'
      eCtx.fillRect(wx + ww / 2 - 1, wy, 2, wh)
      eCtx.fillRect(wx, wy + wh * 0.48, ww, 2)
    }
  }

  const map = new THREE.CanvasTexture(cCanvas)
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.colorSpace = THREE.SRGBColorSpace
  const emissiveMap = new THREE.CanvasTexture(eCanvas)
  emissiveMap.wrapS = THREE.RepeatWrapping
  emissiveMap.wrapT = THREE.RepeatWrapping
  emissiveMap.colorSpace = THREE.SRGBColorSpace
  return { map, emissiveMap }
}

export function buildPerimeterBuildings(
  parent: THREE.Object3D,
  specs: readonly CityBuildingSpec[],
  materials: ReturnType<typeof createCityPbrMaterials>,
) {
  const group = new THREE.Group()
  group.name = 'perimeter-buildings'
  const facadeTex = createPerimeterFacadeTextures()
  const roofMat = createMat('#2f3845', { roughness: 0.65, metalness: 0.24 })
  const plinthMat = createMat('#69635b', { roughness: 0.9 })

  specs.forEach((spec, idx) => {
    const building = new THREE.Group()
    building.position.set(...spec.pos)
    building.rotation.y = spec.rotation ?? 0
    const [width, height, depth] = spec.size
    const repX = Math.max(1, Math.round(width / 10))
    const repY = Math.max(1, Math.round(height / 10))
    let bodyMat: THREE.Material = materials.stone
    if (facadeTex) {
      const mMap = facadeTex.map.clone()
      mMap.repeat.set(repX, repY)
      mMap.needsUpdate = true
      const eMap = facadeTex.emissiveMap.clone()
      eMap.repeat.set(repX, repY)
      eMap.needsUpdate = true
      bodyMat = new THREE.MeshStandardMaterial({
        color: idx % 2 === 0 ? '#dfd4c1' : '#d2c4ae',
        map: mMap,
        emissive: new THREE.Color('#ffbe6b'),
        emissiveMap: eMap,
        emissiveIntensity: 0.72,
        roughness: 0.84,
      })
    }

    const plinthH = Math.min(2.6, height * 0.22)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, plinthH, depth + 0.25), plinthMat)
    plinth.position.y = plinthH / 2
    building.add(plinth)

    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), bodyMat)
    body.position.y = height / 2
    building.add(body)

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.45, 0.32, depth + 0.45), materials.stone)
    cornice.position.y = height - 0.15
    building.add(cornice)

    if (spec.roof === 'mansard') {
      const roofH = Math.min(3.2, height * 0.24)
      const roofGeo = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.84, Math.SQRT1_2, roofH, 4)
      roofGeo.rotateY(Math.PI / 4)
      const roof = new THREE.Mesh(roofGeo, roofMat)
      roof.scale.set(width + 0.2, 1, depth + 0.2)
      roof.position.y = height + roofH / 2
      building.add(roof)
    } else if (spec.roof === 'gable') {
      const roofH = Math.min(2.4, height * 0.2)
      const roofGeo = new THREE.CylinderGeometry(0.05, Math.SQRT1_2, roofH, 4)
      roofGeo.rotateY(Math.PI / 4)
      const roof = new THREE.Mesh(roofGeo, roofMat)
      roof.scale.set(width + 0.3, 1, depth + 0.3)
      roof.position.y = height + roofH / 2
      building.add(roof)
    }
    group.add(building)
  })

  group.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = false
      object.receiveShadow = true
    }
  })
  parent.add(group)
  return group
}

/** Creates a small flock of poetic gliding waterbirds with subtle wing-beat animation. */
export function createGlidingBirds(
  parent: THREE.Object3D,
  center: CityTuple,
  radius: number,
  count = 3,
  tint = '#e8eef5',
): (time: number) => void {
  const flock = new THREE.Group()
  flock.name = 'gliding-waterbirds'
  const birdMat = createMat(tint, { roughness: 0.75, side: THREE.DoubleSide })
  const wingGeo = new THREE.PlaneGeometry(0.45, 0.16)
  const birds: Array<{ root: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh; phase: number; r: number }> = []

  for (let i = 0; i < count; i += 1) {
    const root = new THREE.Group()
    const leftWing = new THREE.Mesh(wingGeo, birdMat)
    leftWing.position.x = -0.22
    const rightWing = new THREE.Mesh(wingGeo, birdMat)
    rightWing.position.x = 0.22
    root.add(leftWing, rightWing)
    flock.add(root)
    birds.push({
      root,
      leftWing,
      rightWing,
      phase: (i / count) * Math.PI * 2,
      r: radius * (0.75 + (i % 3) * 0.2),
    })
  }
  parent.add(flock)

  return (time: number) => {
    for (const b of birds) {
      const angle = time * 0.14 + b.phase
      b.root.position.set(
        center[0] + Math.cos(angle) * b.r,
        center[1] + Math.sin(time * 0.6 + b.phase) * 0.7,
        center[2] + Math.sin(angle) * b.r * 0.55,
      )
      b.root.rotation.y = -angle
      const flap = Math.sin(time * 4.5 + b.phase * 2) * 0.42
      b.leftWing.rotation.z = flap
      b.rightWing.rotation.z = -flap
    }
  }
}

export type SoftParticleKind = 'dot' | 'snow' | 'petal'

const softParticleTextureCache = new Map<SoftParticleKind, THREE.CanvasTexture>()

/** Returns a cached soft alpha CanvasTexture for particle sprites ('dot' | 'snow' | 'petal'). */
export function createSoftParticleTexture(kind: SoftParticleKind): THREE.CanvasTexture {
  const cached = softParticleTextureCache.get(kind)
  if (cached) return cached

  if (typeof document === 'undefined') {
    const fallback = new THREE.CanvasTexture(undefined as unknown as HTMLCanvasElement)
    softParticleTextureCache.set(kind, fallback)
    return fallback
  }

  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const cx = size * 0.5
    const cy = size * 0.5
    ctx.clearRect(0, 0, size, size)

    if (kind === 'dot') {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx)
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
      grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)')
      grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.18)')
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, size, size)
    } else if (kind === 'snow') {
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx * 0.85)
      coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
      coreGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.45)')
      coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)')
      ctx.fillStyle = coreGrad
      ctx.beginPath()
      ctx.arc(cx, cy, cx * 0.85, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)'
      ctx.lineCap = 'round'
      for (let i = 0; i < 6; i += 1) {
        const angle = (i * Math.PI) / 3
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(angle)
        ctx.lineWidth = 2.1
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0, -cx * 0.78)
        ctx.stroke()

        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(-4.5, -cx * 0.48)
        ctx.lineTo(0, -cx * 0.34)
        ctx.lineTo(4.5, -cx * 0.48)
        ctx.stroke()
        ctx.restore()
      }
    } else {
      // 'petal': soft notched cherry-blossom / flower petal silhouette
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(-0.22)
      const grad = ctx.createRadialGradient(0, 2, 2, 0, 0, cx * 0.78)
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
      grad.addColorStop(0.58, 'rgba(255, 246, 250, 0.86)')
      grad.addColorStop(1, 'rgba(255, 232, 240, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(0, 22)
      ctx.bezierCurveTo(-18, 14, -20, -10, -7, -21)
      ctx.quadraticCurveTo(0, -15, 7, -21)
      ctx.bezierCurveTo(20, -10, 18, 14, 0, 22)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  softParticleTextureCache.set(kind, tex)
  return tex
}
