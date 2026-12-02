import * as THREE from 'three'
import { createMat, makeGlowSprite } from '../materials'
import { applyPbrSet } from '../pbrMaterials'
import type { DioramaTextures } from '../types'

export interface GeorgiaPalette {
  tuffStone: THREE.MeshStandardMaterial
  slateRoof: THREE.MeshStandardMaterial
  granite: THREE.MeshStandardMaterial
  basalt: THREE.MeshStandardMaterial
  darkRecess: THREE.MeshStandardMaterial
  darkOak: THREE.MeshStandardMaterial
  brass: THREE.MeshStandardMaterial
  candleGlow: THREE.MeshStandardMaterial
  fireEmber: THREE.MeshStandardMaterial
}

export function createGeorgiaPalette(textures: DioramaTextures): GeorgiaPalette {
  return {
    tuffStone: applyPbrSet(
      createMat('#b8ab98', { roughness: 0.86, bumpMap: textures.darkStoneTex, bumpScale: 0.045 }),
      'limestone',
      3,
      3,
    ),
    slateRoof: applyPbrSet(
      createMat('#2a313a', { roughness: 0.62, metalness: 0.08 }),
      'slate',
      3,
      3,
    ),
    granite: applyPbrSet(
      createMat('#646a70', { roughness: 0.9, bumpMap: textures.darkStoneTex, bumpScale: 0.05 }),
      'cobble',
      3,
      2,
    ),
    basalt: applyPbrSet(
      createMat('#3e434a', { roughness: 0.92, flatShading: true }),
      'basalt',
      2,
      2,
      { normalScale: 0.85 },
    ),
    darkRecess: createMat('#1b1e24', { roughness: 0.95, metalness: 0.05 }),
    darkOak: createMat('#3d2b1f', { roughness: 0.86, bumpMap: textures.weatheredWoodTex, bumpScale: 0.04 }),
    brass: createMat('#eab95a', { roughness: 0.28, metalness: 0.82 }),
    candleGlow: createMat('#ffd994', { emissive: '#ff9634', emissiveIntensity: 0.64, roughness: 0.38 }),
    fireEmber: createMat('#ffba62', { emissive: '#ff6c22', emissiveIntensity: 1.2, roughness: 0.45 }),
  }
}

function createArchShape(width: number, totalHeight: number): THREE.Shape {
  const r = width * 0.5
  const rectH = Math.max(0.05, totalHeight - r)
  const shape = new THREE.Shape()
  shape.moveTo(-r, 0)
  shape.lineTo(-r, rectH)
  shape.absarc(0, rectH, r, Math.PI, 0, true)
  shape.lineTo(r, 0)
  shape.closePath()
  return shape
}

/** Recessed arched lancet window with protruding carved stone pilasters, archivolt molding, and sill. */
function createRecessedArchedWindow(
  width: number,
  height: number,
  depth: number,
  frameMat: THREE.MeshStandardMaterial,
  recessMat: THREE.MeshStandardMaterial,
  glowMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const grp = new THREE.Group()
  const r = width * 0.5
  const rectH = Math.max(0.1, height - r)
  const pilasterW = Math.max(0.1, width * 0.2)

  // Stone pilasters & arched hood molding
  for (const side of [-1, 1]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(pilasterW, rectH, depth), frameMat)
    pilaster.position.set(side * (r + pilasterW * 0.42), rectH * 0.5, depth * 0.25)
    grp.add(pilaster)
  }
  const archRing = new THREE.Mesh(
    new THREE.TorusGeometry(r + pilasterW * 0.42, pilasterW * 0.55, 6, 12, Math.PI),
    frameMat,
  )
  archRing.position.set(0, rectH, depth * 0.28)
  grp.add(archRing)

  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(width + pilasterW * 2.4, pilasterW * 0.85, depth * 1.2),
    frameMat,
  )
  sill.position.set(0, -pilasterW * 0.3, depth * 0.3)
  grp.add(sill)

  // Dark recessed jamb cavity
  const jambGeo = new THREE.ExtrudeGeometry(createArchShape(width, height), {
    depth: depth * 0.35,
    bevelEnabled: false,
  })
  const jamb = new THREE.Mesh(jambGeo, recessMat)
  jamb.position.z = -depth * 0.15
  grp.add(jamb)

  // Recessed glowing arched glass pane
  const paneGeo = new THREE.ExtrudeGeometry(createArchShape(width * 0.78, height * 0.9), {
    depth: depth * 0.18,
    bevelEnabled: false,
  })
  const pane = new THREE.Mesh(paneGeo, glowMat)
  pane.position.set(0, height * 0.04, depth * 0.02)
  grp.add(pane)

  if (width >= 0.7) {
    const mullion = new THREE.Mesh(
      new THREE.BoxGeometry(pilasterW * 0.35, height * 0.85, depth * 0.22),
      frameMat,
    )
    mullion.position.set(0, height * 0.44, depth * 0.16)
    grp.add(mullion)
  }

  return grp
}

/** Recessed Georgian arched stone doorway with stepped archivolt moldings and iron-strapped oak door. */
function createArchedDoorway(
  width: number,
  height: number,
  depth: number,
  frameMat: THREE.MeshStandardMaterial,
  recessMat: THREE.MeshStandardMaterial,
  doorMat: THREE.MeshStandardMaterial,
  ironMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const grp = new THREE.Group()
  const r = width * 0.5
  const rectH = Math.max(0.2, height - r)
  const trimW = Math.max(0.16, width * 0.16)

  // Outer & inner stepped stone pilasters + archivolts
  for (const [stepIdx, scale] of [
    [0, 1.0],
    [1, 0.58],
  ] as const) {
    const wOff = r + trimW * (0.45 + stepIdx * 0.85)
    const pW = trimW * scale
    const pD = depth * (0.68 + stepIdx * 0.38)
    for (const side of [-1, 1]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(pW, rectH, pD), frameMat)
      pil.position.set(side * wOff, rectH * 0.5, pD * 0.35)
      grp.add(pil)
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(wOff, pW * 0.58, 6, 14, Math.PI), frameMat)
    arch.position.set(0, rectH, pD * 0.38)
    grp.add(arch)
  }

  const keystone = new THREE.Mesh(new THREE.BoxGeometry(trimW * 0.9, trimW * 1.25, depth * 0.95), frameMat)
  keystone.position.set(0, rectH + r + trimW * 0.95, depth * 0.42)
  grp.add(keystone)

  // Stone threshold step
  const threshold = new THREE.Mesh(
    new THREE.BoxGeometry(width + trimW * 3.4, trimW * 0.75, depth * 1.45),
    frameMat,
  )
  threshold.position.set(0, trimW * 0.25, depth * 0.42)
  grp.add(threshold)

  // Dark recessed doorway jamb + recessed oak door
  const recessGeo = new THREE.ExtrudeGeometry(createArchShape(width, height), {
    depth: depth * 0.3,
    bevelEnabled: false,
  })
  const recess = new THREE.Mesh(recessGeo, recessMat)
  recess.position.z = -depth * 0.12
  grp.add(recess)

  const doorGeo = new THREE.ExtrudeGeometry(createArchShape(width * 0.88, height * 0.94), {
    depth: depth * 0.2,
    bevelEnabled: false,
  })
  const door = new THREE.Mesh(doorGeo, doorMat)
  door.position.set(0, trimW * 0.3, depth * 0.02)
  grp.add(door)

  // Iron strap hinges
  for (const hy of [height * 0.28, height * 0.58]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.76, 0.06, depth * 0.08), ironMat)
    strap.position.set(0, hy, depth * 0.22)
    grp.add(strap)
  }

  return grp
}

/** 1:1 格鲁吉亚圣三一石砌修道院与独立钟楼 (Gergeti-style cross-in-square stone basilica + conical drum spire + arched bell tower). */
export function createTrinitySanctuary(palette: GeorgiaPalette, glowTex: THREE.Texture) {
  const sanctuary = new THREE.Group()
  sanctuary.name = 'georgia-trinity-sanctuary'
  const halos: THREE.Sprite[] = []

  // Dressed stone terrace platform
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(19, 1.4, 15.5), palette.granite)
  plinth.position.y = 0.7
  sanctuary.add(plinth)

  // Cross-in-square church nave & transept volumes
  const nave = new THREE.Mesh(new THREE.BoxGeometry(13.5, 7.6, 8.2), palette.tuffStone)
  nave.position.y = 5.2
  const transept = new THREE.Mesh(new THREE.BoxGeometry(7.8, 8.2, 12.0), palette.tuffStone)
  transept.position.y = 5.5
  sanctuary.add(nave, transept)

  // Gabled slate roofs over cross arms
  const addGableCap = (w: number, d: number, y: number, rotY = 0) => {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.68, 2.4, 4), palette.slateRoof)
    cap.rotation.y = Math.PI / 4 + rotY
    cap.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d))
    cap.position.y = y
    sanctuary.add(cap)
  }
  addGableCap(14.6, 9.2, 10.1)
  addGableCap(8.6, 13.0, 10.6)

  // Recessed arched stained lancet windows with carved stone moldings
  for (const [wx, wy, wz, ry] of [
    [-2.4, 4.6, 6.02, 0],
    [2.4, 4.6, 6.02, 0],
    [0, 4.8, -6.02, Math.PI],
    [6.76, 4.6, 0, Math.PI / 2],
    [-6.76, 4.6, 0, -Math.PI / 2],
  ] as [number, number, number, number][]) {
    const win = createRecessedArchedWindow(
      0.86,
      2.55,
      0.28,
      palette.tuffStone,
      palette.darkRecess,
      palette.candleGlow,
    )
    win.position.set(wx, wy, wz)
    win.rotation.y = ry
    sanctuary.add(win)
  }

  // Carved stepped arched doorways on the west (causeway-facing) and south nave portals
  for (const [dx, dy, dz, ry, dw, dh] of [
    [-6.76, 1.4, 0, -Math.PI / 2, 1.45, 2.75],
    [0, 1.4, 6.02, 0, 1.3, 2.55],
  ] as [number, number, number, number, number, number][]) {
    const portal = createArchedDoorway(
      dw,
      dh,
      0.34,
      palette.tuffStone,
      palette.darkRecess,
      palette.darkOak,
      palette.slateRoof,
    )
    portal.position.set(dx, dy, dz)
    portal.rotation.y = ry
    sanctuary.add(portal)
  }

  // Tall 12-faceted central stone drum + iconic steep conical slate spire + Georgian Grapevine Cross
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 6.2, 12), palette.tuffStone)
  drum.position.y = 12.6
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2
    const slit = createRecessedArchedWindow(
      0.44,
      2.2,
      0.2,
      palette.tuffStone,
      palette.darkRecess,
      palette.candleGlow,
    )
    slit.position.set(Math.cos(a) * 2.42, 11.75, Math.sin(a) * 2.42)
    slit.rotation.y = -a + Math.PI / 2
    sanctuary.add(slit)
  }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.95, 5.6, 12), palette.slateRoof)
  spire.position.y = 18.4
  const crossV = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), palette.brass)
  crossV.position.y = 22.0
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.14), palette.brass)
  crossH.position.y = 22.3
  crossH.rotation.z = 0.08 // subtle St. Nino curved arms nod
  sanctuary.add(drum, spire, crossV, crossH)

  // Detached stone Bell Tower beside sanctuary + iron sanctuary fire brazier
  const bTower = new THREE.Group()
  bTower.position.set(-12.2, 0, 2.8)
  const bBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 4.2), palette.granite)
  bBase.position.y = 2.6
  bTower.add(bBase)
  for (const [px, pz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]] as const) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.8, 8), palette.tuffStone)
    col.position.set(px, 7.1, pz)
    bTower.add(col)
  }
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 10), palette.brass)
  bell.position.y = 7.4
  const bRoof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 2.8, 4), palette.slateRoof)
  bRoof.rotation.y = Math.PI / 4
  bRoof.position.y = 10.3
  bTower.add(bell, bRoof)

  // Sanctuary fire brazier bowl
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.45, 0.8, 10), palette.slateRoof)
  bowl.position.set(-4.2, 1.8, 7.6)
  const flame = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), palette.fireEmber)
  flame.position.set(-4.2, 2.45, 7.6)
  const halo = makeGlowSprite(glowTex, '#ffb658', 8.5, 0.34)
  halo.position.set(-4.2, 2.8, 7.6)
  halos.push(halo)

  const mainHalo = makeGlowSprite(glowTex, '#ffd08a', 14, 0.2)
  mainHalo.position.set(0, 7.2, 0)
  halos.push(mainHalo)

  sanctuary.add(bTower, bowl, flame, halo, mainHalo)
  return { sanctuary, halos, flame }
}

/** 1:1 斯瓦涅季古石碉楼 (Tapered medieval Svaneti Koshki stone watchtower with machicolation crown). */
export function createSvanWatchtower(palette: GeorgiaPalette, glowTex: THREE.Texture, height = 18.5) {
  const tower = new THREE.Group()
  tower.name = 'georgia-svan-watchtower'

  const baseW = 4.6
  const topW = 3.55
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(topW * 0.707, baseW * 0.707, height, 4),
    palette.granite,
  )
  shaft.rotation.y = Math.PI / 4
  shaft.position.y = height * 0.5
  tower.add(shaft)

  // Corbelled machicolation stone crown gallery
  const crown = new THREE.Mesh(new THREE.BoxGeometry(topW + 0.8, 2.1, topW + 0.8), palette.tuffStone)
  crown.position.y = height + 0.8
  const roof = new THREE.Mesh(new THREE.ConeGeometry((topW + 1.2) * 0.72, 2.6, 4), palette.slateRoof)
  roof.rotation.y = Math.PI / 4
  roof.position.y = height + 3.1
  tower.add(crown, roof)

  // Recessed arched watch-gallery windows on all 4 crown faces
  const crownHalf = (topW + 0.8) * 0.5
  for (const [wx, wz, ry] of [
    [0, crownHalf, 0],
    [0, -crownHalf, Math.PI],
    [crownHalf, 0, Math.PI / 2],
    [-crownHalf, 0, -Math.PI / 2],
  ] as [number, number, number][]) {
    const crownWin = createRecessedArchedWindow(
      0.96,
      1.38,
      0.24,
      palette.tuffStone,
      palette.darkRecess,
      palette.candleGlow,
    )
    crownWin.position.set(wx, height + 0.15, wz)
    crownWin.rotation.y = ry
    tower.add(crownWin)
  }

  // Recessed arched arrow-loop windows along the tapered shaft
  for (const [wyFrac, ry] of [
    [0.58, 0],
    [0.72, Math.PI / 2],
  ] as [number, number][]) {
    const wy = height * wyFrac
    const halfW = THREE.MathUtils.lerp(baseW, topW, wyFrac) * 0.5
    const slit = createRecessedArchedWindow(
      0.46,
      1.25,
      0.2,
      palette.tuffStone,
      palette.darkRecess,
      palette.candleGlow,
    )
    slit.position.set(Math.sin(ry) * halfW, wy, Math.cos(ry) * halfW)
    slit.rotation.y = ry
    tower.add(slit)
  }

  // Classic Svaneti elevated arched doorway with carved stone moldings
  const doorFrac = 0.22
  const doorY = height * doorFrac
  const doorHalfW = THREE.MathUtils.lerp(baseW, topW, doorFrac) * 0.5
  const doorway = createArchedDoorway(
    1.05,
    2.05,
    0.28,
    palette.tuffStone,
    palette.darkRecess,
    palette.darkOak,
    palette.slateRoof,
  )
  doorway.position.set(0, doorY, doorHalfW)
  tower.add(doorway)

  const halo = makeGlowSprite(glowTex, '#ffbe66', 6.5, 0.22)
  halo.position.y = height + 1.0
  tower.add(halo)

  return { tower, halo }
}

/** 1:1 格鲁吉亚十字圣碑 (Carved granite mountain prayer cross stele). */
export function createGeorgianCrossPillar(palette: GeorgiaPalette) {
  const grp = new THREE.Group()
  grp.name = 'georgia-stone-cross'
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.6), palette.granite)
  plinth.position.y = 0.35
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.4, 0.28), palette.tuffStone)
  stem.position.y = 1.9
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.36, 0.26), palette.tuffStone)
  bar.position.y = 2.45
  grp.add(plinth, stem, bar)
  return grp
}

/** 1:1 高加索乌什巴双子圣剑雪峰 (Dramatic twin razor-spire Ushba craggy basalt-and-snow massif, rising ~112 m). */
export function createSwordTwinPeaks(glowTex: THREE.Texture) {
  const massif = new THREE.Group()
  massif.name = 'horizon-mountains'
  massif.userData.horizonVariant = 'georgia'

  const WIDTH = 380
  const DEPTH = 185
  const geo = new THREE.PlaneGeometry(WIDTH, DEPTH, 160, 80)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const col = new Float32Array(pos.count * 3)

  const snowGeo = new THREE.PlaneGeometry(WIDTH, DEPTH, 160, 80)
  snowGeo.rotateX(-Math.PI / 2)
  const snowPos = snowGeo.attributes.position

  const screeCol = new THREE.Color('#2c3932')
  const basaltCol = new THREE.Color('#424a54')
  const iceSnowCol = new THREE.Color('#e8eff6')
  const alpenglowCol = new THREE.Color('#ffd6c4')
  const tmp = new THREE.Color()

  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i)
    const vz = pos.getZ(i)
    const fallZ = Math.max(0, 1 - Math.pow(Math.abs(vz) / (DEPTH * 0.48), 2.2))
    const fallX = Math.max(0, 1 - Math.pow(Math.abs(vx) / (WIDTH * 0.48), 2.4))

    // Left North Sword Spire (tall dramatic blade at x = -28, z = -8)
    const dLeft = Math.hypot((vx + 28) / 24, (vz + 8) / 26)
    const spireLeft = Math.max(0, 1 - Math.pow(dLeft, 0.72)) * 106

    // Right South Sword Spire (twin blade across glacial col at x = +20, z = 2)
    const dRight = Math.hypot((vx - 20) / 22, (vz - 2) / 24)
    const spireRight = Math.max(0, 1 - Math.pow(dRight, 0.74)) * 94

    // Connecting icy saddle col ridge + flanking Caucasus serrated shoulders
    const colRidge = Math.exp(-Math.pow((vx + 4) / 30, 2) - Math.pow((vz + 3) / 14, 2)) * 56
    const flanks =
      Math.exp(-Math.pow(vz / 38, 2)) *
      (Math.abs(Math.sin(vx * 0.042 + 0.6) * Math.cos(vz * 0.055)) * 42 +
        Math.abs(Math.sin(vx * 0.095 - 1.1)) * 18)

    // Craggy arête ridge relief & glacially-carved couloir gullies
    const arete1 = (1 - Math.abs(Math.sin(vx * 0.11 + vz * 0.09))) * 8.5
    const arete2 = (1 - Math.abs(Math.cos(vx * 0.23 - vz * 0.19))) * 4.2
    const couloir = Math.sin(vx * 0.37 + vz * 0.31) * 2.1
    const cragRelief = (arete1 + arete2 + couloir) * Math.exp(-Math.pow(vx / 120, 2)) * Math.exp(-Math.pow(vz / 52, 2))

    const rawH = Math.max(spireLeft, spireRight, colRidge, flanks) + cragRelief
    const h = rawH * fallZ * fallX - (1 - fallZ * fallX) * 1.6
    pos.setY(i, h)

    // Snow mantle clings to upper spires, glacial col, and gentler high-altitude shelves
    const snowLine = 34 + Math.sin(vx * 0.09) * 5 + Math.cos(vz * 0.14) * 3
    snowPos.setY(i, h > snowLine ? h + 0.32 : h - 1.8)

    if (h > 64) {
      tmp.copy(iceSnowCol).lerp(alpenglowCol, Math.min(1, (h - 64) / 36))
    } else if (h > 26) {
      tmp.copy(basaltCol).lerp(iceSnowCol, Math.min(1, (h - 26) / 28))
    } else {
      tmp.copy(screeCol).lerp(basaltCol, Math.max(0, Math.min(1, h / 26)))
    }
    col[i * 3] = tmp.r
    col[i * 3 + 1] = tmp.g
    col[i * 3 + 2] = tmp.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  snowGeo.computeVertexNormals()

  const rockMat = applyPbrSet(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }),
    'basalt',
    12,
    8,
    { useDiffuse: false, normalScale: 0.85 },
  )
  const peakMesh = new THREE.Mesh(geo, rockMat)
  peakMesh.position.set(0, -0.5, -148)
  massif.add(peakMesh)

  const snowMat = applyPbrSet(
    new THREE.MeshStandardMaterial({ color: '#eef4fa', roughness: 0.84, metalness: 0.02 }),
    'snow',
    10,
    6,
    { normalScale: 0.45 },
  )
  const snowMesh = new THREE.Mesh(snowGeo, snowMat)
  snowMesh.position.set(0, -0.5, -148)
  massif.add(snowMesh)

  // Glowing Alpenglow crown halo nestled between the Twin Sword Spires
  const peakHalo = makeGlowSprite(glowTex, '#ffd1b8', 110, 0.24)
  peakHalo.position.set(-4, 78, -146)
  massif.add(peakHalo)

  return { massif, peakHalo }
}

/** Rugged craggy basalt rock outcrop cluster for embedding Didgori monuments. */
export function createBasaltOutcrop(
  palette: GeorgiaPalette,
  radius = 2.0,
  height = 1.4,
  seed = 1,
): THREE.Group {
  const grp = new THREE.Group()
  grp.name = 'georgia-basalt-outcrop'
  const count = radius > 6 ? 9 : 5
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + seed * 0.73
    const dist = i === 0 ? 0 : radius * (0.28 + ((i * 37 + seed * 13) % 55) / 100)
    const r = radius * (i === 0 ? 0.56 : 0.3 + ((i * 23 + seed * 7) % 28) / 100)
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), palette.basalt)
    const sy = (height / Math.max(0.5, radius)) * (0.75 + ((i * 19 + seed) % 45) / 100)
    rock.scale.set(1.15, sy, 0.92)
    rock.rotation.set(
      (((i * 17 + seed) % 10) - 5) * 0.08,
      a * 1.3,
      (((i * 29 + seed) % 10) - 5) * 0.08,
    )
    rock.position.set(Math.cos(a) * dist, height * 0.28, Math.sin(a) * dist)
    grp.add(rock)
  }
  return grp
}

function createBeveledFulleredBladeGeo(bladeW: number, bladeH: number): THREE.ExtrudeGeometry {
  const w2 = bladeW * 0.5
  const t2 = bladeW * 0.17
  const shape = new THREE.Shape()
  shape.moveTo(-w2, 0)
  shape.lineTo(-w2 * 0.42, t2)
  shape.lineTo(-w2 * 0.16, t2 * 0.44)
  shape.lineTo(w2 * 0.16, t2 * 0.44)
  shape.lineTo(w2 * 0.42, t2)
  shape.lineTo(w2, 0)
  shape.lineTo(w2 * 0.42, -t2)
  shape.lineTo(w2 * 0.16, -t2 * 0.44)
  shape.lineTo(-w2 * 0.16, -t2 * 0.44)
  shape.lineTo(-w2 * 0.42, -t2)
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: bladeH,
    steps: 6,
    bevelEnabled: false,
  })
  geo.rotateX(-Math.PI / 2)

  // Subtle taper toward the plunge base
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i)
    const frac = Math.max(0, Math.min(1, y / bladeH))
    const taper = 0.72 + frac * 0.28
    pos.setX(i, pos.getX(i) * taper)
  }
  geo.computeVertexNormals()
  return geo
}

/** 1:1 迪德戈里圣剑碑 (Colossal Didgori monumental medieval bronze-iron broadsword plunged into rugged basalt rock). */
export function createColossalSword(
  palette: GeorgiaPalette,
  glowTex: THREE.Texture,
  height = 22,
  tiltX = 0,
  tiltZ = 0,
) {
  const sword = new THREE.Group()
  sword.name = 'georgia-didgori-giant-sword'

  const steelMat = createMat('#636c78', { roughness: 0.24, metalness: 0.86 })
  const fullerMat = createMat('#b88b46', { roughness: 0.34, metalness: 0.78 })
  const leatherMat = createMat('#3a271f', { roughness: 0.88, metalness: 0.04 })
  const runeGlowMat = createMat('#ffd38c', { emissive: '#ff9634', emissiveIntensity: 0.45, roughness: 0.32 })

  const bladeH = height * 0.72
  const bladeW = height * 0.072
  const guardY = bladeH

  // Beveled fullered steel broadsword blade plunging into basalt outcrop
  const blade = new THREE.Mesh(createBeveledFulleredBladeGeo(bladeW, bladeH), steelMat)
  blade.position.y = -0.5
  sword.add(blade)

  // Bronze fuller spine inlay & glowing rune strip seated inside the recessed fuller channel
  const fuller = new THREE.Mesh(new THREE.BoxGeometry(bladeW * 0.22, bladeH * 0.88, bladeW * 0.16), fullerMat)
  fuller.position.y = bladeH * 0.47
  const runeLine = new THREE.Mesh(new THREE.BoxGeometry(bladeW * 0.1, bladeH * 0.66, bladeW * 0.19), runeGlowMat)
  runeLine.position.y = bladeH * 0.54
  sword.add(fuller, runeLine)

  // Ornate curved Georgian bronze crossguard with ricasso collar, flared quillons & embossed boss
  const guardW = height * 0.24
  const ricasso = new THREE.Mesh(new THREE.BoxGeometry(bladeW * 1.18, bladeW * 0.45, bladeW * 0.52), palette.brass)
  ricasso.position.y = guardY - bladeW * 0.28
  sword.add(ricasso)

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(guardW * 0.5, bladeW * 0.46, bladeW * 0.54), palette.brass)
    arm.position.set(side * guardW * 0.24, guardY + bladeW * 0.06, 0)
    arm.rotation.z = side * 0.12

    const quillon = new THREE.Mesh(new THREE.ConeGeometry(bladeW * 0.34, guardW * 0.16, 6), palette.brass)
    quillon.rotation.z = side * -Math.PI / 2.2
    quillon.position.set(side * (guardW * 0.53), guardY + bladeW * 0.2, 0)

    const finial = new THREE.Mesh(new THREE.SphereGeometry(bladeW * 0.2, 8, 6), palette.brass)
    finial.position.set(side * (guardW * 0.61), guardY + bladeW * 0.24, 0)
    sword.add(arm, quillon, finial)
  }

  const boss = new THREE.Mesh(new THREE.CylinderGeometry(bladeW * 0.52, bladeW * 0.52, bladeW * 0.68, 10), palette.brass)
  boss.rotation.x = Math.PI / 2
  boss.position.y = guardY
  const bossRing = new THREE.Mesh(new THREE.TorusGeometry(bladeW * 0.44, bladeW * 0.09, 6, 12), fullerMat)
  bossRing.position.set(0, guardY, bladeW * 0.34)
  const bossRingBack = bossRing.clone()
  bossRingBack.position.z = -bladeW * 0.34
  sword.add(boss, bossRing, bossRingBack)

  // Leather-wrapped tapered hilt grip with bronze wire wrap rings
  const gripH = height * 0.16
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(bladeW * 0.25, bladeW * 0.33, gripH, 10), leatherMat)
  grip.position.y = guardY + gripH * 0.5
  sword.add(grip)

  const wrapCount = 5
  for (let w = 0; w < wrapCount; w += 1) {
    const frac = (w + 0.5) / wrapCount
    const ringR = THREE.MathUtils.lerp(bladeW * 0.33, bladeW * 0.25, frac)
    const wrapRing = new THREE.Mesh(new THREE.TorusGeometry(ringR, bladeW * 0.045, 6, 12), palette.brass)
    wrapRing.rotation.x = Math.PI / 2
    wrapRing.position.y = guardY + frac * gripH
    sword.add(wrapRing)
  }

  // Flared bronze pommel collar + faceted wheel pommel + finial
  const pommelY = guardY + gripH + bladeW * 0.42
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(bladeW * 0.36, bladeW * 0.25, bladeW * 0.26, 8), palette.brass)
  collar.position.y = guardY + gripH + bladeW * 0.08
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(bladeW * 0.54, bladeW * 0.54, bladeW * 0.38, 8), palette.brass)
  pommel.rotation.x = Math.PI / 2
  pommel.position.y = pommelY
  const pommelCap = new THREE.Mesh(new THREE.OctahedronGeometry(bladeW * 0.24, 0), palette.brass)
  pommelCap.position.y = pommelY + bladeW * 0.58

  const halo = makeGlowSprite(glowTex, '#ffd086', height * 0.45, 0.14)
  halo.position.y = guardY
  sword.add(collar, pommel, pommelCap, halo)

  // Rugged basalt rock outcrop collar at the plunge base
  const baseRock = createBasaltOutcrop(palette, bladeW * 2.1, bladeW * 1.45, Math.round(height * 13))
  sword.add(baseRock)

  sword.rotation.set(tiltX, 0, tiltZ)
  return { sword, runeGlowMat, halo }
}
