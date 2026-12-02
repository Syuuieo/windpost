import * as THREE from 'three'
import { createMat, makeGlowSprite } from '../materials'
import { applyPbrSet } from '../pbrMaterials'
import type { DioramaTextures } from '../types'

export interface GizaPalette {
  limestone: THREE.MeshStandardMaterial
  pyramidCasing: THREE.MeshStandardMaterial
  smoothCasing: THREE.MeshStandardMaterial
  sandstone: THREE.MeshStandardMaterial
  nemes: THREE.MeshStandardMaterial
  granite: THREE.MeshStandardMaterial
  gold: THREE.MeshStandardMaterial
  lapis: THREE.MeshStandardMaterial
  ember: THREE.MeshStandardMaterial
  runeGlow: THREE.MeshStandardMaterial
  palmTrunk: THREE.MeshStandardMaterial
  palmFrond: THREE.MeshStandardMaterial
}

function makeSeededRand(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function createFallbackTex(r: number, g: number, b: number): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1)
  tex.needsUpdate = true
  return tex
}

/** Procedural Egyptian weathered ashlar limestone block texture for Giza monuments. */
function createLimestoneMasonryTexture(): THREE.Texture {
  if (typeof document === 'undefined') return createFallbackTex(205, 170, 116)
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const rand = makeSeededRand(299792)
    ctx.fillStyle = '#cda974'
    ctx.fillRect(0, 0, 512, 512)

    const rows = 16
    const rowH = 512 / rows
    for (let r = 0; r < rows; r += 1) {
      const y = r * rowH
      const offset = (r % 2) * 32
      let x = -offset
      while (x < 512) {
        const w = 44 + Math.floor(rand() * 34)
        const shade = (rand() - 0.5) * 26
        const rr = Math.min(240, Math.max(150, Math.round(212 + shade)))
        const gg = Math.min(220, Math.max(120, Math.round(174 + shade * 0.85)))
        const bb = Math.min(185, Math.max(85, Math.round(118 + shade * 0.65)))
        ctx.fillStyle = `rgb(${rr},${gg},${bb})`
        ctx.fillRect(x + 1, y + 1, w - 2, rowH - 2)

        // Subtle wind-eroded grain specks
        for (let k = 0; k < 6; k += 1) {
          ctx.fillStyle = rand() > 0.5 ? 'rgba(110,78,45,0.16)' : 'rgba(255,236,198,0.14)'
          ctx.fillRect(x + 3 + rand() * (w - 6), y + 3 + rand() * (rowH - 6), 3 + rand() * 5, 2)
        }
        x += w
      }
      // Horizontal course shadow seam
      ctx.fillStyle = 'rgba(92, 66, 38, 0.34)'
      ctx.fillRect(0, y, 512, 2)
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.repeat.set(3, 3)
  return tex
}

/** Procedural Aswan pink granite & carved hieroglyphic central register for obelisks. */
function createObeliskHieroglyphTexture(): THREE.Texture {
  if (typeof document === 'undefined') return createFallbackTex(156, 114, 88)
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const rand = makeSeededRand(1859)
    ctx.fillStyle = '#9c7258'
    ctx.fillRect(0, 0, 256, 1024)

    // Granite mineral flecks
    for (let i = 0; i < 2400; i += 1) {
      const pick = rand()
      ctx.fillStyle =
        pick < 0.34
          ? 'rgba(54,34,26,0.22)'
          : pick < 0.68
            ? 'rgba(218,166,132,0.2)'
            : 'rgba(164,108,82,0.22)'
      ctx.fillRect(rand() * 256, rand() * 1024, 2 + rand() * 3, 2 + rand() * 3)
    }

    // Recessed center vertical hieroglyphic register
    ctx.fillStyle = 'rgba(58, 38, 28, 0.32)'
    ctx.fillRect(88, 48, 80, 928)
    ctx.strokeStyle = 'rgba(214, 174, 102, 0.65)'
    ctx.lineWidth = 4
    ctx.strokeRect(92, 52, 72, 920)

    // Engraved Egyptian cartouches & symbols along the register
    ctx.fillStyle = 'rgba(222, 182, 104, 0.72)'
    ctx.strokeStyle = 'rgba(42, 26, 18, 0.7)'
    ctx.lineWidth = 2
    for (let y = 84; y < 940; y += 54) {
      const kind = Math.floor(rand() * 4)
      if (kind === 0) {
        // Oval royal cartouche
        ctx.beginPath()
        ctx.roundRect(108, y, 40, 34, 14)
        ctx.stroke()
        ctx.fillRect(122, y + 8, 12, 18)
      } else if (kind === 1) {
        // Ankh / scarab motif
        ctx.beginPath()
        ctx.arc(128, y + 10, 8, 0, Math.PI * 2)
        ctx.stroke()
        ctx.fillRect(116, y + 20, 24, 5)
        ctx.fillRect(125, y + 18, 6, 18)
      } else if (kind === 2) {
        // Sun disk & horizon wings
        ctx.beginPath()
        ctx.arc(128, y + 16, 9, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillRect(102, y + 28, 52, 4)
      } else {
        // Twin reed / falcon glyphs
        ctx.fillRect(110, y + 4, 8, 28)
        ctx.fillRect(126, y + 4, 20, 8)
        ctx.fillRect(126, y + 18, 14, 12)
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Procedural striped Nemes headdress texture with weathered limestone & faded royal lapis stripes. */
function createNemesStripeTexture(): THREE.Texture {
  if (typeof document === 'undefined') return createFallbackTex(210, 182, 132)
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const rand = makeSeededRand(7421)
    ctx.fillStyle = '#d4b888'
    ctx.fillRect(0, 0, 256, 256)

    const bandH = 16
    for (let y = 0; y < 256; y += bandH) {
      const isStripe = Math.floor(y / bandH) % 2 === 1
      ctx.fillStyle = isStripe ? 'rgba(52, 74, 102, 0.42)' : 'rgba(222, 194, 142, 0.25)'
      ctx.fillRect(0, y, 256, bandH - 1)
      ctx.fillStyle = 'rgba(130, 96, 56, 0.14)'
      ctx.fillRect(0, y + bandH - 2, 256, 2)
    }

    // Subtle weathered limestone grain
    for (let i = 0; i < 600; i += 1) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(110,80,48,0.12)' : 'rgba(255,240,205,0.1)'
      ctx.fillRect(rand() * 256, rand() * 256, 2 + rand() * 5, 2)
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.repeat.set(2, 2)
  return tex
}

export function createGizaPalette(textures: DioramaTextures): GizaPalette {
  const masonryTex = createLimestoneMasonryTexture()
  const obeliskTex = createObeliskHieroglyphTexture()
  const nemesTex = createNemesStripeTexture()

  const withMatteFinish = (mat: THREE.MeshStandardMaterial, envIntensity = 0.34) => {
    mat.envMapIntensity = envIntensity
    return mat
  }

  return {
    limestone: applyPbrSet(
      withMatteFinish(
        createMat('#d4b686', {
          map: masonryTex,
          roughness: 0.96,
          metalness: 0,
        }),
        0.34,
      ),
      'limestone',
      2,
      2,
      { useDiffuse: false, normalScale: 0.55 },
    ),
    pyramidCasing: withMatteFinish(
      createMat('#d8ba8a', {
        map: masonryTex,
        roughness: 0.94,
        metalness: 0,
        bumpMap: masonryTex,
        bumpScale: 0.09,
      }),
      0.35,
    ),
    smoothCasing: withMatteFinish(
      createMat('#e6d2b0', {
        roughness: 0.72,
        metalness: 0.01,
        bumpMap: textures.plasterBump,
        bumpScale: 0.015,
      }),
      0.45,
    ),
    sandstone: applyPbrSet(
      withMatteFinish(
        createMat('#d4aa70', {
          roughness: 0.96,
          metalness: 0,
        }),
        0.32,
      ),
      'limestone',
      3,
      3,
      { normalScale: 0.48 },
    ),
    nemes: applyPbrSet(
      withMatteFinish(
        createMat('#d8be8e', {
          map: nemesTex,
          roughness: 0.92,
          metalness: 0,
        }),
        0.36,
      ),
      'limestone',
      1,
      1,
      { useDiffuse: false, normalScale: 0.38 },
    ),
    granite: createMat('#b3846a', {
      map: obeliskTex,
      roughness: 0.72,
      metalness: 0.08,
      bumpMap: obeliskTex,
      bumpScale: 0.03,
      emissive: '#8f5f24',
      emissiveIntensity: 0.06,
    }),
    gold: createMat('#eab94e', {
      roughness: 0.24,
      metalness: 0.88,
      emissive: '#946214',
      emissiveIntensity: 0.16,
    }),
    lapis: createMat('#203b5e', { roughness: 0.5, metalness: 0.16 }),
    ember: createMat('#ffbc58', { emissive: '#ff6c1c', emissiveIntensity: 1.35, roughness: 0.35 }),
    runeGlow: createMat('#d8a64c', {
      emissive: '#ffb84d',
      emissiveIntensity: 0.22,
      roughness: 0.38,
      metalness: 0.42,
    }),
    palmTrunk: createMat('#7a5b3e', { roughness: 0.95, bumpMap: textures.darkStoneTex, bumpScale: 0.06 }),
    palmFrond: createMat('#4b6c39', { roughness: 0.82, side: THREE.DoubleSide }),
  }
}

/**
 * 1:1 吉萨金字塔
 * Crisp 4-sided pyramid geometry with layered fine stepped limestone courses,
 * textured ashlar blocks, optional Khafre Tura smooth limestone cap, and gilded Pyramidion.
 */
export function createSteppedPyramid(
  palette: GizaPalette,
  glowTex: THREE.Texture,
  baseSize: number,
  height: number,
  hasSmoothCap = false,
) {
  const pyr = new THREE.Group()
  pyr.name = 'giza-great-pyramid'

  // True sharp-arrised 4-sided pyramid core (flat-shaded per face for strong sunlit/shadow face contrast)
  const coreRadius = baseSize * 0.7071
  const coreGeo = new THREE.ConeGeometry(coreRadius, height * 0.985, 4, 1)
  coreGeo.rotateY(Math.PI / 4)
  const coreMat = palette.pyramidCasing.clone()
  coreMat.flatShading = true
  const core = new THREE.Mesh(coreGeo, coreMat)
  core.position.y = height * 0.985 * 0.5
  pyr.add(core)

  // Fine stepped limestone masonry ledges wrapping the slopes so edges show stepped stone strata
  const courses = Math.max(14, Math.round(height * 0.58))
  const maxStep = hasSmoothCap ? Math.floor(courses * 0.71) : courses - 2
  for (let i = 0; i < maxStep; i += 1) {
    const u = i / courses
    const w = baseSize * (1 - u) * 1.008
    const stepH = (height / courses) * 0.92
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, stepH, w), palette.pyramidCasing)
    slab.position.y = (i + 0.46) * (height / courses)
    pyr.add(slab)
  }

  // Smooth cream-ivory Tura limestone casing preserved on Khafre's upper 28%
  if (hasSmoothCap) {
    const capFrac = 0.705
    const capH = height * (1 - capFrac) * 0.98
    const capR = coreRadius * (1 - capFrac) * 1.015
    const capGeo = new THREE.ConeGeometry(capR, capH, 4)
    capGeo.rotateY(Math.PI / 4)
    const capMat = palette.smoothCasing.clone()
    capMat.flatShading = true
    const cap = new THREE.Mesh(capGeo, capMat)
    cap.position.y = height * capFrac + capH * 0.5
    pyr.add(cap)
  }

  // Subtle gilded Electrum Pyramidion capstone (small & refined, no blown-out haze)
  const tipH = height * 0.068
  const tipR = coreRadius * 0.068 * 1.04
  const tipGeo = new THREE.ConeGeometry(tipR, tipH, 4)
  tipGeo.rotateY(Math.PI / 4)
  const tip = new THREE.Mesh(tipGeo, palette.gold)
  tip.position.y = height - tipH * 0.45

  // Kept invisible at sunset until pyramid encounter awakens or deep night
  const halo = makeGlowSprite(glowTex, '#ffd584', baseSize * 0.24, 0.0)
  halo.position.y = height + 0.8
  pyr.add(tip, halo)

  return { pyramid: pyr, halo }
}

function createRoundedRectShape(width: number, depth: number, radius: number): THREE.Shape {
  const hw = width * 0.5
  const hd = depth * 0.5
  const r = Math.min(radius, hw * 0.45, hd * 0.45)
  const s = new THREE.Shape()
  s.moveTo(-hw + r, -hd)
  s.lineTo(hw - r, -hd)
  s.quadraticCurveTo(hw, -hd, hw, -hd + r)
  s.lineTo(hw, hd - r)
  s.quadraticCurveTo(hw, hd, hw - r, hd)
  s.lineTo(-hw + r, hd)
  s.quadraticCurveTo(-hw, hd, -hw, hd - r)
  s.lineTo(-hw, -hd + r)
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd)
  return s
}

function createArchSteleGeometry(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width * 0.5
  const springY = Math.max(0.2, height - hw)
  const shape = new THREE.Shape()
  shape.moveTo(-hw, 0)
  shape.lineTo(hw, 0)
  shape.lineTo(hw, springY)
  shape.absarc(0, springY, hw, 0, Math.PI, false)
  shape.lineTo(-hw, 0)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 14,
  })
  geo.translate(0, 0, -depth * 0.5)
  return geo
}

function createNemesWingGeometry(side: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(0, 1.55)
  shape.quadraticCurveTo(side * 1.45, 1.4, side * 2.05, 0.2)
  shape.quadraticCurveTo(side * 1.9, -0.75, side * 1.25, -1.35)
  shape.lineTo(side * 0.45, -1.05)
  shape.quadraticCurveTo(side * 0.65, 0.25, 0, 1.55)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  })
  geo.translate(0, 0, -0.21)
  return geo
}

function createNemesLappetGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-0.46, 0.95)
  shape.lineTo(0.46, 0.95)
  shape.lineTo(0.32, -1.25)
  shape.quadraticCurveTo(0, -1.48, -0.32, -1.25)
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 2,
  })
  geo.translate(0, 0, -0.18)
  return geo
}

/**
 * 1:1 狮身人面像（斯芬克斯）
 * Sculpted crouching lion ribcage & haunches, curled tail, outstretched paws with fanned toes,
 * carved round-topped Dream Stele, Horus brazier, flared striped Nemes headdress with royal uraeus,
 * and weathered royal Pharaoh profile.
 */
export function createGreatSphinx(palette: GizaPalette, glowTex: THREE.Texture) {
  const sphinx = new THREE.Group()
  sphinx.name = 'giza-great-sphinx'

  // 1. Stepped weathered bedrock sanctuary platform & carved limestone plinth
  const bedGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(10.8, 25.4, 1.1), {
    depth: 0.82,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.18,
    bevelSegments: 2,
  })
  bedGeo.rotateX(-Math.PI / 2)
  const bed = new THREE.Mesh(bedGeo, palette.sandstone)
  bed.position.y = 0.16

  const plinthGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(8.4, 22.8, 0.85), {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.08,
    bevelSegments: 2,
  })
  plinthGeo.rotateX(-Math.PI / 2)
  const plinth = new THREE.Mesh(plinthGeo, palette.limestone)
  plinth.position.y = 1.05
  sphinx.add(bed, plinth)

  // 2. Sculpted crouching lion ribcage, arched spine, loin, and muscular haunches
  const chest = new THREE.Mesh(new THREE.SphereGeometry(2.72, 20, 14), palette.limestone)
  chest.scale.set(0.96, 0.86, 1.48)
  chest.position.set(0, 3.35, 0.65)

  // Weathered bedrock strata collars along the lion torso
  for (const [sy, sz, rx, rz] of [
    [2.05, -2.1, 2.55, 6.2],
    [2.65, -2.2, 2.48, 5.9],
  ] as [number, number, number, number][]) {
    const stratum = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.94, rx, 0.42, 16), palette.sandstone)
    stratum.scale.set(1.0, 1, rz / (rx * 2))
    stratum.position.set(0, sy, sz)
    sphinx.add(stratum)
  }

  const loin = new THREE.Mesh(new THREE.SphereGeometry(2.35, 18, 12), palette.limestone)
  loin.scale.set(0.92, 0.82, 1.45)
  loin.position.set(0, 3.05, -4.35)

  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 4.85, 2.2),
    new THREE.Vector3(0, 5.08, -1.6),
    new THREE.Vector3(0, 4.78, -5.6),
    new THREE.Vector3(0, 4.18, -9.1),
  ])
  const spine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 18, 1.12, 10, false), palette.limestone)

  const rump = new THREE.Mesh(new THREE.SphereGeometry(2.42, 18, 14), palette.limestone)
  rump.scale.set(1.06, 0.88, 1.18)
  rump.position.set(0, 3.12, -8.75)

  const toeGeo = new THREE.CapsuleGeometry(0.19, 0.44, 4, 8)
  toeGeo.rotateX(Math.PI / 2)

  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(1.62, 14, 12), palette.limestone)
    thigh.scale.set(0.68, 0.96, 1.58)
    thigh.rotation.y = side * 0.12
    thigh.position.set(side * 2.25, 2.72, -7.75)

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.8, 3.5, 12), palette.limestone)
    shin.rotation.x = Math.PI / 2 - 0.14
    shin.position.set(side * 2.46, 1.9, -4.95)

    const rearPaw = new THREE.Mesh(new THREE.SphereGeometry(0.84, 12, 10), palette.limestone)
    rearPaw.scale.set(0.95, 0.54, 1.32)
    rearPaw.position.set(side * 2.52, 1.66, -3.15)
    sphinx.add(thigh, shin, rearPaw)

    for (let t = -1; t <= 1; t += 1) {
      const toe = new THREE.Mesh(toeGeo, palette.sandstone)
      toe.position.set(side * 2.52 + t * 0.28, 1.58, -2.18)
      sphinx.add(toe)
    }
  }

  // Curled lion tail sweeping around the right haunch
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.35, 2.65, -10.8),
    new THREE.Vector3(2.65, 2.28, -10.85),
    new THREE.Vector3(3.48, 1.92, -9.15),
    new THREE.Vector3(3.38, 1.82, -6.95),
  ])
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.27, 8, false), palette.limestone)
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), palette.sandstone)
  tailTip.scale.set(0.9, 0.72, 1.35)
  tailTip.position.set(3.36, 1.84, -6.65)
  sphinx.add(chest, loin, spine, rump, tail, tailTip)

  // 3. Extended crouching forepaws framing the Dream Stele
  const foreToeGeo = new THREE.CapsuleGeometry(0.21, 0.5, 4, 8)
  foreToeGeo.rotateX(Math.PI / 2)

  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(1.42, 14, 12), palette.limestone)
    shoulder.scale.set(0.76, 1.12, 1.18)
    shoulder.position.set(side * 2.1, 3.12, 3.75)

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.9, 6.8, 14), palette.limestone)
    forearm.rotation.x = Math.PI / 2
    forearm.scale.set(1.06, 1, 0.86)
    forearm.position.set(side * 2.1, 2.0, 7.25)

    const paw = new THREE.Mesh(new THREE.SphereGeometry(1.06, 14, 10), palette.limestone)
    paw.scale.set(1.04, 0.58, 1.32)
    paw.position.set(side * 2.1, 1.72, 11.1)
    sphinx.add(shoulder, forearm, paw)

    for (let t = 0; t < 4; t += 1) {
      const offset = (t - 1.5) * 0.34
      const toe = new THREE.Mesh(foreToeGeo, palette.sandstone)
      toe.rotation.y = offset * 0.28
      toe.position.set(side * 2.1 + offset, 1.62, 12.22 - Math.abs(offset) * 0.22)
      sphinx.add(toe)
    }
  }

  // 4. Carved Dream Stele (round-topped red granite tablet) + sculpted Horus Brazier
  const steleBaseGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.65, 1.25, 0.22), {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  })
  steleBaseGeo.rotateX(-Math.PI / 2)
  const steleBase = new THREE.Mesh(steleBaseGeo, palette.sandstone)
  steleBase.position.set(0, 1.4, 5.4)

  const stele = new THREE.Mesh(createArchSteleGeometry(1.96, 3.15, 0.46), palette.granite)
  stele.position.set(0, 1.82, 5.4)

  const brazierProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.46, 0.22),
    new THREE.Vector2(0.28, 0.56),
    new THREE.Vector2(0.68, 0.82),
    new THREE.Vector2(0.94, 1.06),
    new THREE.Vector2(0.82, 1.08),
    new THREE.Vector2(0.54, 0.84),
    new THREE.Vector2(0.0, 0.8),
  ]
  const brazier = new THREE.Mesh(new THREE.LatheGeometry(brazierProfile, 14), palette.lapis)
  brazier.position.set(0, 1.4, 9.15)
  const brazierRim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 16), palette.gold)
  brazierRim.rotation.x = Math.PI / 2
  brazierRim.position.set(0, 2.46, 9.15)

  const fire = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 1), palette.ember)
  fire.position.set(0, 2.66, 9.15)
  const fireHalo = makeGlowSprite(glowTex, '#ffae4c', 5.2, 0.22)
  fireHalo.position.set(0, 2.9, 9.15)
  sphinx.add(steleBase, stele, brazier, brazierRim, fire, fireHalo)

  // 5. Sculpted Royal Pharaoh Head, Flared Striped Nemes Headdress, Uraeus & Weathered Profile
  const headGrp = new THREE.Group()
  headGrp.position.set(0, 7.25, 3.45)

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 2.12, 2.5, 14), palette.limestone)
  neck.position.set(0, -1.25, -0.15)

  // Flared striped Nemes headdress hood (Lathe profile + flared wings + chest lappets)
  const nemesProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.52, 0.15),
    new THREE.Vector2(2.38, 1.35),
    new THREE.Vector2(2.58, 2.35),
    new THREE.Vector2(2.12, 3.25),
    new THREE.Vector2(1.25, 3.72),
    new THREE.Vector2(0.0, 3.82),
  ]
  const nemesHood = new THREE.Mesh(new THREE.LatheGeometry(nemesProfile, 16), palette.nemes)
  nemesHood.scale.set(1.28, 1, 0.88)
  nemesHood.position.set(0, -1.25, -0.45)

  const lappetGeo = createNemesLappetGeometry()
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(createNemesWingGeometry(side), palette.nemes)
    wing.rotation.y = side * -0.28
    wing.position.set(side * 1.12, 0.55, -0.15)

    const lappet = new THREE.Mesh(lappetGeo, palette.nemes)
    lappet.rotation.z = side * -0.15
    lappet.rotation.x = -0.2
    lappet.position.set(side * 1.56, -0.95, 0.68)
    headGrp.add(wing, lappet)
  }

  // Royal headband & sacred Uraeus cobra
  const headband = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.82, 0.34, 16), palette.lapis)
  headband.scale.set(1.18, 1, 0.92)
  headband.position.set(0, 1.65, 0.08)

  const uraeusCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.68, 1.48),
    new THREE.Vector3(0, 2.02, 1.72),
    new THREE.Vector3(0, 2.42, 1.56),
    new THREE.Vector3(0, 2.66, 1.7),
  ])
  const uraeusBody = new THREE.Mesh(new THREE.TubeGeometry(uraeusCurve, 12, 0.1, 8, false), palette.gold)
  const uraeusHood = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), palette.gold)
  uraeusHood.scale.set(1.25, 1.38, 0.42)
  uraeusHood.position.set(0, 2.52, 1.64)
  const uraeusHead = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 8), palette.gold)
  uraeusHead.rotation.x = Math.PI * 0.42
  uraeusHead.position.set(0, 2.68, 1.78)

  // Weathered royal Pharaoh profile (cranium, brow, cheekbones, weathered nose, lips & beard)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(1.36, 20, 16), palette.limestone)
  cranium.scale.set(0.88, 1.14, 0.96)
  cranium.position.set(0, 0.38, 0.62)

  const browRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 1.38, 4, 10), palette.limestone)
  browRidge.rotation.z = Math.PI / 2
  browRidge.position.set(0, 1.06, 1.52)

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.44, 10, 8), palette.limestone)
    cheek.scale.set(1.08, 0.72, 0.76)
    cheek.position.set(side * 0.62, 0.24, 1.54)

    const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), palette.sandstone)
    eyelid.scale.set(1.25, 0.62, 0.58)
    eyelid.position.set(side * 0.46, 0.68, 1.64)
    headGrp.add(cheek, eyelid)
  }

  // Weathered nose bridge (blunted tip)
  const noseShape = new THREE.Shape()
  noseShape.moveTo(0, 0.55)
  noseShape.lineTo(0.26, -0.18)
  noseShape.lineTo(0.06, -0.26)
  noseShape.lineTo(-0.08, 0.1)
  noseShape.closePath()
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  })
  noseGeo.translate(0, 0, -0.17)
  noseGeo.rotateY(-Math.PI / 2)
  const nose = new THREE.Mesh(noseGeo, palette.sandstone)
  nose.position.set(0, 0.48, 1.72)

  const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.52, 4, 8), palette.limestone)
  lips.rotation.z = Math.PI / 2
  lips.position.set(0, -0.26, 1.64)

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), palette.limestone)
  chin.scale.set(0.95, 0.85, 0.92)
  chin.position.set(0, -0.66, 1.48)

  const chinBeard = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.32, 8), palette.sandstone)
  chinBeard.rotation.x = -0.08
  chinBeard.position.set(0, -1.24, 1.44)

  headGrp.add(
    neck,
    nemesHood,
    headband,
    uraeusBody,
    uraeusHood,
    uraeusHead,
    cranium,
    browRidge,
    nose,
    lips,
    chin,
    chinBeard,
  )
  sphinx.add(headGrp)

  return { sphinx, fire, fireHalo }
}

/**
 * 1:1 古埃及玫瑰花岗岩方尖碑
 * Refined tapering Aswan granite obelisk with carved hieroglyphic texture and gilded pyramidion tip
 * (no blown-out white neon light strips).
 */
export function createEgyptianObelisk(palette: GizaPalette, glowTex: THREE.Texture, height = 10.5) {
  const ob = new THREE.Group()
  ob.name = 'giza-obelisk'

  const baseLower = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.95, 2.7), palette.sandstone)
  baseLower.position.y = 0.475
  const baseUpper = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.65, 2.05), palette.sandstone)
  baseUpper.position.y = 1.275

  const shaftH = height - 2.9
  const shaftGeo = new THREE.CylinderGeometry(0.42, 0.82, shaftH, 4)
  shaftGeo.rotateY(Math.PI / 4)
  const shaft = new THREE.Mesh(shaftGeo, palette.granite)
  shaft.position.y = 1.6 + shaftH * 0.5

  const tipGeo = new THREE.ConeGeometry(0.42, 1.35, 4)
  tipGeo.rotateY(Math.PI / 4)
  const tip = new THREE.Mesh(tipGeo, palette.gold)
  tip.position.y = height - 0.65

  const halo = makeGlowSprite(glowTex, '#ffd588', 2.8, 0.0)
  halo.position.y = height - 0.2
  ob.add(baseLower, baseUpper, shaft, tip, halo)

  return { obelisk: ob, halo }
}

/** 1:1 尼罗河椰枣树 (Curved ringed trunk + feathery arched palm frond crown & golden date clusters). */
export function createDatePalm(palette: GizaPalette, height = 7.4, leanAngle = 0.14) {
  const palm = new THREE.Group()
  palm.name = 'giza-date-palm'

  const segs = 7
  const segH = height / segs
  let curX = 0
  let curY = 0
  for (let i = 0; i < segs; i += 1) {
    const t = i / segs
    const rBot = THREE.MathUtils.lerp(0.32, 0.16, t)
    const rTop = THREE.MathUtils.lerp(0.28, 0.15, t)
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH * 1.12, 7), palette.palmTrunk)
    const angle = leanAngle * (0.4 + t * 0.9)
    seg.rotation.z = -angle
    curX += Math.sin(angle) * segH * 0.82
    curY += Math.cos(angle) * segH
    seg.position.set(curX, curY - segH * 0.5, 0)
    palm.add(seg)
  }

  const crown = new THREE.Group()
  crown.position.set(curX, curY, 0)

  // Golden date clusters beneath fronds
  for (let d = 0; d < 3; d += 1) {
    const a = (d * Math.PI * 2) / 3
    const dates = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 5), palette.gold)
    dates.rotation.x = Math.PI
    dates.position.set(Math.cos(a) * 0.35, -0.45, Math.sin(a) * 0.35)
    crown.add(dates)
  }

  // Arched segmented palm fronds
  const frondCount = 11
  for (let f = 0; f < frondCount; f += 1) {
    const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.15
    const pitch = f % 3 === 0 ? 0.32 : 0.62
    const fGrp = new THREE.Group()
    fGrp.rotation.y = yaw

    const bladeA = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.2, 2, 3), palette.palmFrond)
    bladeA.rotation.x = Math.PI / 2 - pitch
    bladeA.position.set(0, Math.sin(pitch) * 0.95, Math.cos(pitch) * 1.05)

    const bladeB = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.9, 3), palette.palmFrond)
    bladeB.rotation.x = Math.PI / 2 + 0.25
    bladeB.scale.set(1.2, 1, 0.2)
    bladeB.position.set(0, Math.sin(pitch) * 1.45 - 0.38, Math.cos(pitch) * 2.0 + 0.72)

    fGrp.add(bladeA, bladeB)
    crown.add(fGrp)
  }

  palm.add(crown)
  return palm
}

/** 古埃及莲花柱石柱（替代现代白色围栏的谷庙砂岩立柱）。 */
export function createLotusPillar(palette: GizaPalette, height = 3.8) {
  const col = new THREE.Group()
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 1.15), palette.sandstone)
  plinth.position.y = 0.21
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, height - 1.15, 10), palette.sandstone)
  shaft.position.y = 0.42 + (height - 1.15) * 0.5
  const neckBand = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 10), palette.lapis)
  neckBand.position.y = height - 0.82
  const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.34, 0.72, 8), palette.sandstone)
  capital.position.y = height - 0.36
  col.add(plinth, shaft, neckBand, capital)
  return col
}
