import * as THREE from 'three'
import { createMat, makeGlowSprite } from '../materials'
import { applyPbrSet } from '../pbrMaterials'
import { createSoftParticleTexture } from './cityKit'

/** 哈尔格林姆斯风格阶梯玄武岩管风琴灯塔 (Hallgrímskirkja-inspired Stepped Basalt Cliff Lighthouse). */
export function createHallgrimurCliffLighthouse(glowTex: THREE.Texture) {
  const lh = new THREE.Group()
  lh.name = 'red-white-lighthouse'

  const concreteMat = applyPbrSet(
    createMat('#cfd7e0', { roughness: 0.72, metalness: 0.08 }),
    'slate',
    1.5,
    4,
    { normalScale: 0.45 },
  )
  const basaltWallMat = applyPbrSet(
    createMat('#485564', { roughness: 0.84, metalness: 0.12 }),
    'basalt',
    1.5,
    4,
    { normalScale: 0.65 },
  )
  const darkIronMat = createMat('#1f2630', { roughness: 0.38, metalness: 0.76 })
  const doorGlowMat = createMat('#ffd38a', { emissive: '#ffab48', emissiveIntensity: 1.0 })
  const lanternMat = createMat('#fff0c4', {
    emissive: '#ffc464',
    emissiveIntensity: 1.15,
    roughness: 0.18,
  })

  // Symmetrical stepped basalt organ columns flanking the central tower
  const pipeHeights = [4.5, 6.2, 8.0, 10.2, 12.6, 15.2, 12.6, 10.2, 8.0, 6.2, 4.5]
  const stepW = 0.72
  pipeHeights.forEach((h, idx) => {
    const offset = (idx - 5) * stepW
    const depth = idx === 5 ? 3.2 : 2.4 - Math.abs(idx - 5) * 0.18
    const col = new THREE.Mesh(
      new THREE.BoxGeometry(stepW * 0.92, h, depth),
      Math.abs(idx - 5) <= 1 ? concreteMat : basaltWallMat,
    )
    col.position.set(offset, h / 2, -Math.abs(idx - 5) * 0.12)
    col.castShadow = true
    col.receiveShadow = true
    lh.add(col)
  })

  // Illuminated Gothic arched chapel portal at the base
  const portal = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.6, 0.25), doorGlowMat)
  portal.position.set(0, 1.9, 1.68)
  const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.0, 0.2), darkIronMat)
  portalFrame.position.set(0, 2.0, 1.56)
  lh.add(portal, portalFrame)

  // Glowing observation gallery + rotating Fresnel beacon lantern atop the central spire (y = 15.2)
  const galleryDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.95, 0.35, 16), darkIronMat)
  galleryDeck.position.y = 15.35
  const lanternRoom = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 1.75, 12), lanternMat)
  lanternRoom.position.y = 16.4
  const copperCap = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.9, 12), darkIronMat)
  copperCap.position.y = 18.2
  const spireTip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.8, 8), darkIronMat)
  spireTip.position.y = 19.8
  lh.add(galleryDeck, lanternRoom, copperCap, spireTip)

  const halo = makeGlowSprite(glowTex, '#ffd588', 7.5, 0.55)
  halo.position.y = 16.5
  const lampLight = new THREE.PointLight('#ffd27d', 2.2, 55, 1.5)
  lampLight.position.y = 16.5
  lh.add(halo, lampLight)

  // Subtle volumetric rotating dual beam (lightweight translucent additive cones aimed out over water only)
  const beamPivot = new THREE.Group()
  beamPivot.position.y = 16.5
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe4a8',
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const fresnel = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), lanternMat)
  beamPivot.add(fresnel)

  const outerLen = 36
  const outerGeo = new THREE.ConeGeometry(4.2, outerLen, 18, 1, true)
  outerGeo.translate(0, -outerLen / 2, 0)
  const coreLen = 30
  const coreGeo = new THREE.ConeGeometry(1.85, coreLen, 16, 1, true)
  coreGeo.translate(0, -coreLen / 2, 0)

  for (const dir of [-1, 1] as const) {
    const tilt = 0.07
    const rotX = dir > 0 ? -Math.PI / 2 + tilt : Math.PI / 2 - tilt
    const outerCone = new THREE.Mesh(outerGeo, beamMat)
    outerCone.rotation.x = rotX
    outerCone.castShadow = false
    outerCone.receiveShadow = false
    const coreCone = new THREE.Mesh(coreGeo, beamMat)
    coreCone.rotation.x = rotX
    coreCone.castShadow = false
    coreCone.receiveShadow = false
    beamPivot.add(outerCone, coreCone)
  }

  lh.add(beamPivot)

  return { lh, lanternMat, halo, lampLight, beamPivot, beamMat, fresnel }
}

/** Nordic A-Frame black-timber cabin with full-height glowing glass gable wall. */
export function createIcelandicAFrameCabin(glowTex: THREE.Texture): THREE.Group {
  const cabin = new THREE.Group()
  cabin.name = 'iceland-aframe-cabin'

  const timberMat = applyPbrSet(createMat('#20252d', { roughness: 0.82 }), 'slate', 2.5, 3, {
    normalScale: 0.55,
  })
  const deckMat = createMat('#5d4736', { roughness: 0.86 })
  const snowMat = applyPbrSet(createMat('#dce8f4', { roughness: 0.9 }), 'snow', 2.5, 3, {
    normalScale: 0.45,
  })
  const warmGlassMat = createMat('#ffd692', {
    emissive: '#ffaa44',
    emissiveIntensity: 0.85,
    roughness: 0.18,
  })

  // Timber terrace deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 8.4), deckMat)
  deck.position.y = 0.18
  cabin.add(deck)

  // Build clean 2 pitched roof panels for crisp A-frame silhouette
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 7.2), timberMat)
    panel.position.set(side * 1.45, 2.55, -0.3)
    panel.rotation.z = -side * 1.06
    panel.castShadow = true
    const snow = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.14, 7.25), snowMat)
    snow.position.set(side * 1.56, 2.66, -0.3)
    snow.rotation.z = -side * 1.06
    cabin.add(panel, snow)
  }

  // Full-height glowing glass gable front + steel mullions
  const glassShape = new THREE.Shape()
  glassShape.moveTo(-2.7, 0.35)
  glassShape.lineTo(2.7, 0.35)
  glassShape.lineTo(0, 4.85)
  glassShape.closePath()
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(glassShape), warmGlassMat)
  glass.position.z = 3.22
  cabin.add(glass)

  for (const mx of [-1.2, 0, 1.2]) {
    const mullionH = mx === 0 ? 4.4 : 2.6
    const mul = new THREE.Mesh(new THREE.BoxGeometry(0.1, mullionH, 0.12), timberMat)
    mul.position.set(mx, 0.35 + mullionH / 2, 3.26)
    cabin.add(mul)
  }
  const transom = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 0.12), timberMat)
  transom.position.set(0, 2.45, 3.26)
  cabin.add(transom)

  const glow = makeGlowSprite(glowTex, '#ffbe6b', 4.5, 0.28)
  glow.position.set(0, 2.2, 3.9)
  cabin.add(glow)

  return cabin
}

/** Traditional Icelandic turf-roofed black-timber cottage (Torfbæir) nestled into coastal slopes. */
export function createIcelandicTurfCottage(glowTex: THREE.Texture, wallTint = '#232830'): THREE.Group {
  const group = new THREE.Group()
  group.name = 'iceland-turf-cottage'

  const wallMat = applyPbrSet(createMat(wallTint, { roughness: 0.85 }), 'slate', 2.5, 1.5, {
    normalScale: 0.45,
  })
  const turfMat = createMat('#344c36', { roughness: 0.94 })
  const snowMat = applyPbrSet(createMat('#dce8f4', { roughness: 0.92 }), 'snow', 2, 2.5, {
    normalScale: 0.45,
  })
  const trimMat = createMat('#dde3eb', { roughness: 0.72 })
  const windowMat = createMat('#ffdc9a', { emissive: '#ffaa44', emissiveIntensity: 0.78 })

  const body = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.2, 5.4), wallMat)
  body.position.y = 1.6
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 6.0), turfMat)
    roof.position.set(side * 2.0, 3.85, 0)
    roof.rotation.z = -side * 0.46
    const snow = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.16, 5.9), snowMat)
    snow.position.set(side * 2.0, 4.12, 0)
    snow.rotation.z = -side * 0.46
    group.add(roof, snow)
  }

  for (const wx of [-2.2, 2.2]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 0.14), trimMat)
    frame.position.set(wx, 1.7, 2.72)
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.86, 0.18), windowMat)
    pane.position.set(wx, 1.7, 2.74)
    group.add(frame, pane)
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.18), trimMat)
  door.position.set(0, 1.05, 2.72)
  const glow = makeGlowSprite(glowTex, '#ffbd68', 2.6, 0.2)
  glow.position.set(2.2, 1.7, 3.1)
  group.add(door, glow)

  return group
}

/** Crystalline Jökulsárlón glacial iceberg with glossy translucent glacial shading. */
export function createGlacialIceberg(scale = 1, seed = 1): THREE.Group {
  const berg = new THREE.Group()
  berg.name = 'jokulsarlon-iceberg'

  const iceMat = new THREE.MeshPhysicalMaterial({
    color: '#a8eeff',
    emissive: '#175c80',
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.04,
    transmission: 0.56,
    thickness: 2.2,
    ior: 1.31,
    transparent: true,
    opacity: 0.88,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    flatShading: true,
  })

  const coreGeo = new THREE.DodecahedronGeometry(3.2 * scale, 1)
  const pos = coreGeo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const jag = 0.72 + 0.45 * Math.abs(Math.sin(vx * 0.9 + seed) * Math.cos(vz * 0.8 - seed))
    pos.setXYZ(i, vx * jag, vy > 0 ? vy * (0.85 + 0.5 * jag) : vy * 0.4, vz * jag)
  }
  coreGeo.computeVertexNormals()
  const main = new THREE.Mesh(coreGeo, iceMat)
  main.position.y = 0.4 * scale
  berg.add(main)

  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.4 * scale, 3.8 * scale, 5), iceMat)
  spire.position.set(-1.1 * scale, 1.8 * scale, 0.4 * scale)
  spire.rotation.z = 0.24
  berg.add(spire)

  const shard = new THREE.Mesh(new THREE.ConeGeometry(0.95 * scale, 2.7 * scale, 5), iceMat)
  shard.position.set(1.25 * scale, 1.35 * scale, -0.55 * scale)
  shard.rotation.z = -0.32
  shard.rotation.x = 0.18
  berg.add(shard)

  return berg
}

/** Multi-segment sculpted Humpback Whale with tapered curved pectoral fins & sweeping tail fluke. */
export function createSculptedWhale(): THREE.Group {
  const whale = new THREE.Group()
  whale.name = 'humpback-whale'

  const skinMat = createMat('#1c2c3c', { roughness: 0.42, metalness: 0.16 })
  const bellyMat = createMat('#94aec2', { roughness: 0.58 })

  // Streamlined lathe torso along Y, rotated so head (+Y) faces +X and tail (-Y) faces -X
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.02, -4.3), // tail peduncle tip
    new THREE.Vector2(0.24, -3.5),
    new THREE.Vector2(0.42, -2.4),
    new THREE.Vector2(0.74, -1.1),
    new THREE.Vector2(1.06, 0.3),
    new THREE.Vector2(1.16, 1.5), // broad chest/shoulders
    new THREE.Vector2(1.02, 2.55),
    new THREE.Vector2(0.72, 3.35),
    new THREE.Vector2(0.34, 3.85), // rostrum
    new THREE.Vector2(0.02, 4.05),
  ]
  const bodyGeo = new THREE.LatheGeometry(profile, 20)
  bodyGeo.rotateZ(-Math.PI / 2)
  bodyGeo.scale(1.0, 0.84, 0.92)
  const body = new THREE.Mesh(bodyGeo, skinMat)
  whale.add(body)

  // Lighter ventral throat/belly contour
  const bellyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.02, -1.6),
      new THREE.Vector2(0.68, -0.4),
      new THREE.Vector2(0.96, 1.35),
      new THREE.Vector2(0.74, 2.7),
      new THREE.Vector2(0.22, 3.55),
      new THREE.Vector2(0.02, 3.75),
    ],
    14,
  )
  bellyGeo.rotateZ(-Math.PI / 2)
  bellyGeo.scale(1.0, 0.62, 0.84)
  const belly = new THREE.Mesh(bellyGeo, bellyMat)
  belly.position.y = -0.28
  whale.add(belly)

  // Small curved dorsal fin
  const dorsalShape = new THREE.Shape()
  dorsalShape.moveTo(-0.55, 0)
  dorsalShape.quadraticCurveTo(-0.2, 0.42, 0.15, 0.52)
  dorsalShape.quadraticCurveTo(0.08, 0.18, 0.32, 0)
  dorsalShape.closePath()
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  })
  dorsalGeo.translate(0, 0, -0.06)
  const dorsal = new THREE.Mesh(dorsalGeo, skinMat)
  dorsal.position.set(-1.35, 0.58, 0)
  whale.add(dorsal)

  // Tapered curved pectoral fins (signature long humpback flippers)
  const finShape = new THREE.Shape()
  finShape.moveTo(0.45, 0)
  finShape.quadraticCurveTo(0.58, 1.35, -0.15, 2.85)
  finShape.quadraticCurveTo(-0.42, 3.45, -0.78, 3.75)
  finShape.quadraticCurveTo(-0.72, 2.95, -0.45, 2.0)
  finShape.quadraticCurveTo(-0.25, 0.9, -0.25, 0)
  finShape.closePath()
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  })
  finGeo.rotateX(Math.PI / 2)

  for (const side of [-1, 1] as const) {
    const flipper = new THREE.Mesh(finGeo, skinMat)
    flipper.position.set(1.1, -0.34, side * 0.72)
    flipper.scale.set(1, 1, side)
    flipper.rotation.y = side * -0.26
    flipper.rotation.x = side * 0.16
    whale.add(flipper)
  }

  // Sweeping crescent tail fluke with central notch
  const flukeShape = new THREE.Shape()
  flukeShape.moveTo(0.42, 0)
  flukeShape.quadraticCurveTo(0.12, 0.75, -0.48, 1.65)
  flukeShape.quadraticCurveTo(-0.82, 2.05, -1.08, 2.15)
  flukeShape.quadraticCurveTo(-0.78, 1.25, -0.52, 0.28)
  flukeShape.lineTo(-0.32, 0)
  flukeShape.lineTo(-0.52, -0.28)
  flukeShape.quadraticCurveTo(-0.78, -1.25, -1.08, -2.15)
  flukeShape.quadraticCurveTo(-0.82, -2.05, -0.48, -1.65)
  flukeShape.quadraticCurveTo(0.12, -0.75, 0.42, 0)
  flukeShape.closePath()
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  })
  flukeGeo.rotateX(Math.PI / 2)
  const fluke = new THREE.Mesh(flukeGeo, skinMat)
  fluke.position.set(-4.15, 0.06, 0)
  fluke.rotation.z = 0.12
  whale.add(fluke)

  return whale
}

/** Refined moored Nordic wooden fishing boat with sculpted hull, raked wheelhouse & warm deck lantern. */
export function createNordicHarborBoat(glowTex: THREE.Texture): THREE.Group {
  const boat = new THREE.Group()
  boat.name = 'iceland-nordic-boat'

  const hullMat = createMat('#482a1e', { roughness: 0.76 })
  const gunwaleMat = createMat('#2b1b15', { roughness: 0.72 })
  const trimMat = createMat('#dfd6c7', { roughness: 0.68 })
  const deckMat = createMat('#74543c', { roughness: 0.82 })
  const glassMat = createMat('#ffd996', { emissive: '#ffaa44', emissiveIntensity: 0.75, roughness: 0.2 })
  const lanternMat = createMat('#ffe09c', { emissive: '#ffab44', emissiveIntensity: 1.1 })

  // Sculpted double-ended/transom Nordic hull planform
  const hullShape = new THREE.Shape()
  hullShape.moveTo(-4.3, -1.05)
  hullShape.lineTo(-1.8, -1.45)
  hullShape.quadraticCurveTo(1.8, -1.4, 4.6, 0)
  hullShape.quadraticCurveTo(1.8, 1.4, -1.8, 1.45)
  hullShape.lineTo(-4.3, 1.05)
  hullShape.closePath()

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelThickness: 0.24,
    bevelSize: 0.2,
    bevelSegments: 3,
  })
  hullGeo.rotateX(-Math.PI / 2)
  const hull = new THREE.Mesh(hullGeo, hullMat)
  hull.position.y = -0.32
  boat.add(hull)

  // Raised wooden deck & dark gunwale rim
  const deckGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.12, bevelEnabled: false })
  deckGeo.rotateX(-Math.PI / 2)
  const deck = new THREE.Mesh(deckGeo, deckMat)
  deck.scale.set(0.93, 1, 0.88)
  deck.position.y = 0.78
  const gunwale = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.16), gunwaleMat)
  gunwale.position.set(4.55, 0.96, 0)
  boat.add(deck, gunwale)

  // Raked Nordic wheelhouse cabin
  const cabinShape = new THREE.Shape()
  cabinShape.moveTo(-1.35, 0)
  cabinShape.lineTo(1.25, 0)
  cabinShape.lineTo(0.92, 1.55)
  cabinShape.lineTo(-1.35, 1.55)
  cabinShape.closePath()
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.78,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  })
  cabinGeo.translate(0, 0, -0.89)
  const cabin = new THREE.Mesh(cabinGeo, trimMat)
  cabin.position.set(-0.7, 0.88, 0)
  boat.add(cabin)

  // Warm glowing cabin windows (front + sides)
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 1.38), glassMat)
  frontGlass.position.set(0.42, 1.88, 0)
  frontGlass.rotation.z = 0.21
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.48, 1.92), glassMat)
  sideGlass.position.set(-0.75, 1.88, 0)
  boat.add(frontGlass, sideGlass)

  // Overhanging wheelhouse roof + smokestack
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 2.05), deckMat)
  roof.position.set(-0.85, 2.48, 0)
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 8), gunwaleMat)
  stack.position.set(-1.65, 2.88, 0.35)
  boat.add(roof, stack)

  // Foremast + crossbar + warm hanging deck lantern
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.3, 8), deckMat)
  mast.position.set(1.55, 2.45, 0)
  const yardarm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 6), deckMat)
  yardarm.rotation.x = Math.PI / 2
  yardarm.position.set(1.55, 3.85, 0)
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), lanternMat)
  lantern.position.set(1.55, 3.72, 0.42)
  const halo = makeGlowSprite(glowTex, '#ffd080', 2.4, 0.42)
  halo.position.set(1.55, 3.72, 0.42)
  boat.add(mast, yardarm, lantern, halo)

  return boat
}

/** Steaming Iceland Blue Lagoon geothermal hot-spring pool with soft silica water & rising steam particles. */
export function createGeothermalPool(_glowTex: THREE.Texture) {
  const pool = new THREE.Group()
  pool.name = 'iceland-geothermal-lagoon'

  const basinMat = applyPbrSet(
    createMat('#1f262e', { roughness: 0.92, flatShading: true }),
    'basalt',
    1.5,
    1.5,
    { normalScale: 0.7 },
  )
  const silicaRimMat = createMat('#b6ccd4', { roughness: 0.86 })
  const lagoonMat = createMat('#5eaec2', {
    emissive: '#22586b',
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.08,
    transparent: true,
    opacity: 0.92,
  })

  const silicaRim = new THREE.Mesh(new THREE.CylinderGeometry(5.85, 6.1, 0.18, 24), silicaRimMat)
  silicaRim.position.y = 0.02
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.2, 0.22, 24), lagoonMat)
  waterDisc.position.y = 0.08
  pool.add(silicaRim, waterDisc)

  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2
    const r = 5.45 + (i % 3) * 0.42
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.95 + (i % 3) * 0.3, 0),
      basinMat,
    )
    boulder.position.set(Math.cos(angle) * r, 0.3, Math.sin(angle) * r * 0.78)
    boulder.scale.set(1.2, 0.62, 1.0)
    pool.add(boulder)
  }

  // Soft rising steam particles using soft radial dot texture
  const steamTex = createSoftParticleTexture('dot')
  const count = 32
  const positions = new Float32Array(count * 3)
  const phases = new Float32Array(count)
  const radii = new Float32Array(count)
  const angles = new Float32Array(count)
  for (let i = 0; i < count; i += 1) {
    phases[i] = i / count
    radii[i] = 0.6 + ((i * 37) % 100) / 100 * 3.8
    angles[i] = ((i * 137.5) * Math.PI) / 180
    positions[i * 3] = Math.cos(angles[i]) * radii[i]
    positions[i * 3 + 1] = 0.35 + phases[i] * 3.4
    positions[i * 3 + 2] = Math.sin(angles[i]) * radii[i] * 0.78
  }
  const steamGeo = new THREE.BufferGeometry()
  steamGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const steamMat = new THREE.PointsMaterial({
    map: steamTex,
    color: '#e4f2f7',
    size: 2.4,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    sizeAttenuation: true,
  })
  const steamPoints = new THREE.Points(steamGeo, steamMat)
  steamPoints.name = 'geothermal-steam-particles'
  steamPoints.castShadow = false
  steamPoints.receiveShadow = false
  pool.add(steamPoints)

  const pt = new THREE.PointLight('#8ad4e0', 0.9, 14, 1.6)
  pt.position.set(0, 1.4, 0)
  pool.add(pt)

  const tickSteam = (time: number) => {
    const posAttr = steamGeo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < count; i += 1) {
      const life = (phases[i] + time * 0.14) % 1
      const y = 0.3 + life * 3.6
      const drift = life * 0.65
      const r = radii[i] + Math.sin(time * 0.7 + i) * 0.25
      posAttr.setXYZ(
        i,
        Math.cos(angles[i]) * r + drift,
        y,
        Math.sin(angles[i]) * r * 0.78 + Math.cos(time * 0.5 + i) * 0.2,
      )
    }
    posAttr.needsUpdate = true
    steamMat.opacity = 0.22 + Math.sin(time * 0.9) * 0.05
  }

  return { pool, tickSteam, steamPoints }
}
