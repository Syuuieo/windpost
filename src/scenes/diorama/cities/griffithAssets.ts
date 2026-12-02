import * as THREE from 'three'
import { createMat, makeGlowSprite } from '../materials'
import { applyPbrSet } from '../pbrMaterials'
import type { DioramaTextures } from '../types'

export interface GriffithPalette {
  stucco: THREE.MeshStandardMaterial
  sandstone: THREE.MeshStandardMaterial
  hillEarth: THREE.MeshStandardMaterial
  copperDome: THREE.MeshStandardMaterial
  bronze: THREE.MeshStandardMaterial
  brass: THREE.MeshStandardMaterial
  windowWarm: THREE.MeshStandardMaterial
  iron: THREE.MeshStandardMaterial
  lampGlow: THREE.MeshStandardMaterial
  miaYellow: THREE.MeshStandardMaterial
  sebNavy: THREE.MeshStandardMaterial
  hairDark: THREE.MeshStandardMaterial
  skinTone: THREE.MeshStandardMaterial
  noteGold: THREE.MeshStandardMaterial
  pianoBlack: THREE.MeshStandardMaterial
  pianoIvory: THREE.MeshStandardMaterial
  hollywoodWhite: THREE.MeshStandardMaterial
}

export function createGriffithPalette(textures: DioramaTextures): GriffithPalette {
  return {
    stucco: createMat('#ece4d4', {
      roughness: 0.84,
      bumpMap: textures.plasterBump,
      bumpScale: 0.025,
    }),
    sandstone: applyPbrSet(
      createMat('#ccb79b', { roughness: 0.9, bumpMap: textures.darkStoneTex, bumpScale: 0.04 }),
      'limestone',
      3,
      3,
    ),
    hillEarth: createMat('#3a2e46', {
      roughness: 0.96,
      bumpMap: textures.plasterBump,
      bumpScale: 0.06,
    }),
    copperDome: createMat('#588c79', {
      roughness: 0.4,
      metalness: 0.54,
      emissive: '#1b3d3a',
      emissiveIntensity: 0.16,
    }),
    bronze: createMat('#5c452d', { roughness: 0.36, metalness: 0.78 }),
    brass: createMat('#e8c166', {
      roughness: 0.24,
      metalness: 0.88,
      emissive: '#8f6216',
      emissiveIntensity: 0.18,
    }),
    windowWarm: createMat('#ffd98c', {
      emissive: '#ffaa42',
      emissiveIntensity: 0.52,
      roughness: 0.34,
    }),
    iron: createMat('#20222c', { roughness: 0.46, metalness: 0.72 }),
    lampGlow: createMat('#ffe4a6', {
      emissive: '#ffbd54',
      emissiveIntensity: 1.4,
      roughness: 0.28,
    }),
    miaYellow: createMat('#f6cb38', {
      roughness: 0.56,
      emissive: '#946d0c',
      emissiveIntensity: 0.18,
    }),
    sebNavy: createMat('#1d2746', { roughness: 0.64, metalness: 0.06 }),
    hairDark: createMat('#2c1e1a', { roughness: 0.82 }),
    skinTone: createMat('#e5c4a8', { roughness: 0.86 }),
    noteGold: createMat('#ffe28a', {
      emissive: '#ff88d4',
      emissiveIntensity: 0.88,
      roughness: 0.28,
    }),
    pianoBlack: createMat('#161720', { roughness: 0.26, metalness: 0.42 }),
    pianoIvory: createMat('#efe7d6', { roughness: 0.6, emissive: '#a87d2e', emissiveIntensity: 0.08 }),
    hollywoodWhite: createMat('#f7f1e3', {
      emissive: '#ffe6b8',
      emissiveIntensity: 0.32,
      roughness: 0.72,
    }),
  }
}

/**
 * 1:1 格里菲斯天文台主体建筑
 * Art Deco 象牙白石壁与窗棂 + 青铜穹顶经纬肋条 + 稳固植根于山巅花岗岩峭壁基座（绝不悬空）.
 */
export function createGriffithObservatory(palette: GriffithPalette, glowTex: THREE.Texture) {
  const obs = new THREE.Group()
  obs.name = 'griffith-observatory'

  // Grounded Mount Hollywood rocky bluff bastion anchoring the plinth solidly down into the hill slope
  const cliffBastion = new THREE.Mesh(new THREE.CylinderGeometry(24, 34, 14, 14), palette.hillEarth)
  cliffBastion.position.set(0, -6.9, -1.5)
  const retainingWall = new THREE.Mesh(new THREE.BoxGeometry(44.5, 4.4, 24.5), palette.sandstone)
  retainingWall.position.set(0, 0.2, 0)
  const corniceDeck = new THREE.Mesh(new THREE.BoxGeometry(45.6, 0.45, 25.6), palette.stucco)
  corniceDeck.position.set(0, 2.35, 0)
  obs.add(cliffBastion, retainingWall, corniceDeck)

  // Grand central Samuel Oschin Planetarium drum & cornice bands
  const centralHall = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.6, 8.2, 24), palette.stucco)
  centralHall.position.set(0, 6.4, 0)
  const lowerTrim = new THREE.Mesh(new THREE.CylinderGeometry(9.72, 9.72, 0.42, 24), palette.sandstone)
  lowerTrim.position.set(0, 2.75, 0)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 0.88, 24), palette.sandstone)
  collar.position.set(0, 10.3, 0)

  // Grand central verdigris copper Planetarium Dome with bronze rib seams
  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(9.1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    palette.copperDome,
  )
  mainDome.position.set(0, 10.55, 0)
  for (let r = 0; r < 6; r += 1) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(9.12, 0.06, 6, 32, Math.PI), palette.bronze)
    rib.rotation.y = (r / 6) * Math.PI
    rib.position.set(0, 10.55, 0)
    obs.add(rib)
  }
  const apexSpire = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.2, 10), palette.brass)
  apexSpire.position.set(0, 20.15, 0)
  obs.add(centralHall, lowerTrim, collar, mainDome, apexSpire)

  // Fluted Art Deco pilasters & mullioned glowing windows around central rotunda
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.65, 7.6, 0.58), palette.stucco)
    pilaster.position.set(Math.sin(a) * 9.35, 6.3, Math.cos(a) * 9.35)
    pilaster.rotation.y = a
    obs.add(pilaster)

    if (Math.cos(a) > 0.2 || Math.abs(Math.sin(a)) > 0.45) {
      const wa = a + Math.PI / 12
      const wx = Math.sin(wa) * 9.2
      const wz = Math.cos(wa) * 9.2
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.18, 4.4, 0.25), palette.windowWarm)
      win.position.set(wx, 6.4, wz)
      win.rotation.y = wa
      const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.45, 0.3), palette.bronze)
      mullionV.position.set(wx, 6.4, wz)
      mullionV.rotation.y = wa
      const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.3), palette.bronze)
      mullionH.position.set(wx, 6.5, wz)
      mullionH.rotation.y = wa
      obs.add(win, mullionV, mullionH)
    }
  }

  // Front Art Deco entrance portico + bronze doors + entrance stone steps
  const portico = new THREE.Mesh(new THREE.BoxGeometry(9.4, 7.2, 5.4), palette.stucco)
  portico.position.set(0, 5.9, 8.2)
  const porticoCornice = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.78, 5.8), palette.sandstone)
  porticoCornice.position.set(0, 9.7, 8.2)
  const doors = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.5, 0.4), palette.bronze)
  doors.position.set(0, 4.6, 10.85)
  const doorwayGlow = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.4, 0.45), palette.windowWarm)
  doorwayGlow.position.set(0, 7.55, 10.85)
  const frontStep = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.85, 3.2), palette.sandstone)
  frontStep.position.set(0, 2.6, 11.4)
  obs.add(portico, porticoCornice, doors, doorwayGlow, frontStep)

  // Symmetrical lateral Art Deco telescope wings & copper domes with mullions
  const wingHalos: THREE.Sprite[] = []
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(12.5, 6.4, 8.4), palette.stucco)
    wing.position.set(side * 12.2, 5.5, 0.4)
    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.58, 8.9), palette.sandstone)
    wingRoof.position.set(side * 12.2, 8.85, 0.4)

    for (const wx of [-2.4, 0.8, 4.0]) {
      const px = side * (9.2 + wx)
      const wPane = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.3, 0.25), palette.windowWarm)
      wPane.position.set(px, 5.7, 4.62)
      const wMull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.35, 0.3), palette.bronze)
      wMull.position.set(px, 5.7, 4.62)
      obs.add(wPane, wMull)
    }

    const pavilion = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, 7.0, 8), palette.stucco)
    pavilion.position.set(side * 17.8, 5.8, 0.4)
    const domeRing = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, 0.52, 16), palette.sandstone)
    domeRing.position.set(side * 17.8, 9.4, 0.4)
    const sideDome = new THREE.Mesh(
      new THREE.SphereGeometry(4.5, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      palette.copperDome,
    )
    sideDome.position.set(side * 17.8, 9.55, 0.4)

    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 3.6, 10), palette.brass)
    scope.rotation.x = -0.68
    scope.rotation.z = side * -0.18
    scope.position.set(side * 18.1, 13.1, 2.5)

    const halo = makeGlowSprite(glowTex, '#92e2ff', 8.0, 0.06)
    halo.position.set(side * 17.8, 14.6, 0.4)
    wingHalos.push(halo)

    obs.add(wing, wingRoof, pavilion, domeRing, sideDome, scope, halo)
  }

  // Front Astronomers Monument Obelisk & Armillary Sphere with stepped base
  const monument = new THREE.Group()
  monument.position.set(0, 2.5, 16.2)
  const monPlinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 3.4), palette.sandstone)
  monPlinth.position.y = 0.225
  const monBase = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.65, 0.9, 6), palette.sandstone)
  monBase.position.y = 0.9
  const monSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.88, 6.2, 6), palette.stucco)
  monSpire.position.y = 4.35
  const armillaryOuter = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.065, 8, 22), palette.brass)
  armillaryOuter.position.y = 8.2
  const armillaryInner = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 8, 20), palette.brass)
  armillaryInner.rotation.y = Math.PI / 2
  armillaryInner.position.y = 8.2
  monument.add(monPlinth, monBase, monSpire, armillaryOuter, armillaryInner)
  obs.add(monument)

  const mainHalo = makeGlowSprite(glowTex, '#ffbbec', 15, 0.1)
  mainHalo.position.set(0, 19.8, 0)
  obs.add(mainHalo)

  return { observatory: obs, mainHalo, wingHalos }
}

/** 《爱乐之城》「A Lovely Night」山坡复古黑铸铁双头路灯. */
export function createVintageStreetLamp(palette: GriffithPalette, glowTex: THREE.Texture) {
  const lamp = new THREE.Group()
  lamp.name = 'lala-streetlamp'

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.65, 8), palette.iron)
  base.position.y = 0.325
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 4.1, 10), palette.iron)
  post.position.y = 2.7
  const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), palette.iron)
  crossArm.position.y = 4.78

  const globes: THREE.Mesh[] = []
  const halos: THREE.Sprite[] = []
  for (const gx of [-0.52, 0.52]) {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 8), palette.iron)
    cap.position.set(gx, 5.14, 0)
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), palette.lampGlow)
    globe.position.set(gx, 4.94, 0)
    const halo = makeGlowSprite(glowTex, '#ffd584', 4.2, 0.28)
    halo.position.set(gx, 4.94, 0)
    lamp.add(cap, globe, halo)
    globes.push(globe)
    halos.push(halo)
  }

  lamp.add(base, post, crossArm)
  return { lamp, globes, halos }
}

/**
 * 1:1 《爱乐之城》米娅（明黄连衣裙）与塞巴斯蒂安（深蓝西装）双人华尔兹舞像
 * Journey / La La Land inspired sculptural silhouettes:
 * - Flowing LatheGeometry yellow dress with gentle breeze sway
 * - Tailored navy suit partner with lapel/shirt-V & waltz embrace
 */
export function createLaLaLandDancers(palette: GriffithPalette) {
  const pair = new THREE.Group()
  pair.name = 'lala-waltz-dancers'

  // Mia facing Sebastian slightly inward (waltz pose)
  const mia = new THREE.Group()
  mia.position.set(-0.36, 0, 0.08)
  mia.rotation.y = 0.44

  for (const lx of [-0.075, 0.075]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.026, 0.48, 8), palette.skinTone)
    leg.position.set(lx, 0.24, lx > 0 ? 0.06 : -0.05)
    leg.rotation.x = lx > 0 ? -0.2 : 0.16
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.04, 0.13), palette.miaYellow)
    shoe.position.set(lx, 0.02, lx > 0 ? 0.12 : -0.1)
    mia.add(leg, shoe)
  }

  // Flowing LatheGeometry A-line yellow dress skirt with soft bell flare & hem ripple
  const skirtPts: THREE.Vector2[] = [
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.52, 0.08),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.28, 0.42),
    new THREE.Vector2(0.18, 0.6),
    new THREE.Vector2(0.125, 0.72),
  ]
  const skirtGeo = new THREE.LatheGeometry(skirtPts, 24)
  // Subtle pleated hem wave for sculptural cloth silhouette
  const sPos = skirtGeo.attributes.position
  for (let i = 0; i < sPos.count; i += 1) {
    const px = sPos.getX(i)
    const py = sPos.getY(i)
    const pz = sPos.getZ(i)
    const ang = Math.atan2(pz, px)
    const hemFactor = Math.max(0, 1 - py / 0.72)
    const ripple = 1 + Math.sin(ang * 5) * 0.065 * hemFactor
    sPos.setX(i, px * ripple)
    sPos.setZ(i, pz * ripple)
  }
  skirtGeo.computeVertexNormals()

  const skirt = new THREE.Mesh(skirtGeo, palette.miaYellow)
  skirt.position.y = 0.34

  // Sculpted LatheGeometry bodice tapering to waist and flaring gently to shoulders
  const bodicePts: THREE.Vector2[] = [
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.145, 0.14),
    new THREE.Vector2(0.155, 0.28),
    new THREE.Vector2(0.135, 0.37),
    new THREE.Vector2(0.06, 0.41),
  ]
  const bodice = new THREE.Mesh(new THREE.LatheGeometry(bodicePts, 16), palette.miaYellow)
  bodice.position.y = 1.04

  const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.13, 8), palette.skinTone)
  neckM.position.y = 1.47
  const headM = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), palette.skinTone)
  headM.scale.set(0.92, 1.08, 0.96)
  headM.position.y = 1.59
  const hairM = new THREE.Mesh(
    new THREE.SphereGeometry(0.122, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68),
    palette.hairDark,
  )
  hairM.rotation.x = -0.36
  hairM.position.set(0, 1.61, -0.02)
  const chignon = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), palette.hairDark)
  chignon.position.set(0, 1.56, -0.12)

  // Articulated waltz arms (upper + forearm)
  const armMLead = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.54, 8), palette.skinTone)
  armMLead.rotation.z = -1.16
  armMLead.position.set(0.24, 1.36, 0.08)
  const armMShoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.48, 8), palette.skinTone)
  armMShoulder.rotation.z = 0.74
  armMShoulder.rotation.x = -0.45
  armMShoulder.position.set(0.14, 1.38, 0.16)
  mia.add(skirt, bodice, neckM, headM, hairM, chignon, armMLead, armMShoulder)

  // Sebastian facing Mia in tailored navy suit silhouette
  const seb = new THREE.Group()
  seb.position.set(0.36, 0, -0.08)
  seb.rotation.y = -2.68

  for (const lx of [-0.09, 0.09]) {
    const trouser = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.052, 0.86, 10), palette.sebNavy)
    trouser.position.set(lx, 0.43, lx > 0 ? 0.06 : -0.06)
    trouser.rotation.x = lx > 0 ? 0.14 : -0.14
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.16), palette.iron)
    shoe.position.set(lx, 0.025, lx > 0 ? 0.13 : -0.12)
    seb.add(trouser, shoe)
  }

  // Tailored jacket torso using LatheGeometry for broad shoulders & tapered waist
  const jacketPts: THREE.Vector2[] = [
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.155, 0.22),
    new THREE.Vector2(0.195, 0.46),
    new THREE.Vector2(0.215, 0.64),
    new THREE.Vector2(0.075, 0.72),
  ]
  const jacket = new THREE.Mesh(new THREE.LatheGeometry(jacketPts, 16), palette.sebNavy)
  jacket.scale.set(1.12, 1, 0.78)
  jacket.position.y = 0.82

  // Crisp ivory shirt V-collar & slim dark tie
  const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 4), palette.pianoIvory)
  shirtV.rotation.x = Math.PI
  shirtV.rotation.y = Math.PI / 4
  shirtV.position.set(0, 1.4, 0.13)
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.26, 0.02), palette.iron)
  tie.position.set(0, 1.32, 0.15)

  const neckS = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.13, 8), palette.skinTone)
  neckS.position.y = 1.56
  const headS = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 12), palette.skinTone)
  headS.scale.set(0.92, 1.08, 0.96)
  headS.position.y = 1.69
  const hairS = new THREE.Mesh(
    new THREE.SphereGeometry(0.128, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    palette.hairDark,
  )
  hairS.rotation.x = -0.32
  hairS.position.set(0, 1.71, -0.015)

  const armSLead = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.034, 0.54, 8), palette.sebNavy)
  armSLead.rotation.z = 1.1
  armSLead.position.set(-0.26, 1.4, 0.08)
  const armSWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.034, 0.48, 8), palette.sebNavy)
  armSWaist.rotation.z = -0.68
  armSWaist.rotation.x = -0.55
  armSWaist.position.set(-0.14, 1.26, 0.18)
  seb.add(jacket, shirtV, tie, neckS, headS, hairS, armSLead, armSWaist)

  pair.add(mia, seb)
  pair.userData.update = (time: number) => {
    skirt.rotation.z = Math.sin(time * 1.9) * 0.045
    skirt.rotation.x = Math.cos(time * 1.45) * 0.035
    mia.rotation.z = Math.sin(time * 1.2) * 0.02
    seb.rotation.z = Math.sin(time * 1.2) * 0.015
  }
  return pair
}

/** 1:1 古典黑色大三角钢琴（曲面 ExtrudeGeometry 琴尾、掀盖铜竖琴、琴键与踏板）. */
export function createJazzGrandPiano(palette: GriffithPalette) {
  const piano = new THREE.Group()
  piano.name = 'lala-grand-piano'

  // True S-curved grand piano body silhouette (straight bass side on left, swept treble curve on right)
  const bodyShape = new THREE.Shape()
  bodyShape.moveTo(-0.76, -0.78)
  bodyShape.lineTo(0.76, -0.78)
  bodyShape.lineTo(0.76, 0.15)
  bodyShape.bezierCurveTo(0.76, 0.62, 0.34, 0.72, 0.28, 1.12)
  bodyShape.bezierCurveTo(0.22, 1.54, -0.08, 1.76, -0.4, 1.72)
  bodyShape.bezierCurveTo(-0.68, 1.68, -0.76, 1.42, -0.76, 1.05)
  bodyShape.closePath()

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 20,
  })
  bodyGeo.rotateX(-Math.PI / 2)
  const body = new THREE.Mesh(bodyGeo, palette.pianoBlack)
  body.position.set(0, 0.68, 0)

  // Warm brass harp / soundboard visible inside when lid is propped
  const harpGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.02,
    bevelEnabled: false,
    curveSegments: 16,
  })
  harpGeo.rotateX(-Math.PI / 2)
  const harp = new THREE.Mesh(harpGeo, palette.brass)
  harp.scale.set(0.86, 1, 0.86)
  harp.position.set(0, 1.025, 0.04)

  // Matching curved ExtrudeGeometry lid propped open + brass prop stick
  const lidGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 20,
  })
  lidGeo.rotateX(-Math.PI / 2)
  const lid = new THREE.Mesh(lidGeo, palette.pianoBlack)
  lid.position.set(-0.74, 1.06, 0)
  // Shift geometry pivot to left hinge edge so lid opens cleanly
  lidGeo.translate(0.74, 0, 0)
  lid.rotation.z = 0.44

  const propStick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), palette.brass)
  propStick.position.set(0.56, 1.32, 0.16)
  propStick.rotation.z = -0.14

  // Sculpted ExtrudeGeometry keybed with side cheek-blocks + fallboard + ivory/ebony keys
  const keybedShape = new THREE.Shape()
  keybedShape.moveTo(-0.78, 0)
  keybedShape.lineTo(0.78, 0)
  keybedShape.lineTo(0.78, 0.34)
  keybedShape.lineTo(-0.78, 0.34)
  keybedShape.closePath()
  const keyBedGeo = new THREE.ExtrudeGeometry(keybedShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  })
  keyBedGeo.rotateX(-Math.PI / 2)
  const keyBed = new THREE.Mesh(keyBedGeo, palette.pianoBlack)
  keyBed.position.set(0, 0.67, 1.08)

  for (const cx of [-0.73, 0.73]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.34), palette.pianoBlack)
    cheek.position.set(cx, 0.78, 0.92)
    piano.add(cheek)
  }
  const musicDesk = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.025), palette.pianoBlack)
  musicDesk.position.set(0, 1.14, 0.72)
  musicDesk.rotation.x = -0.22

  const ivoryStrip = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.036, 0.22), palette.pianoIvory)
  ivoryStrip.position.set(0, 0.77, 0.95)
  piano.add(keyBed, musicDesk, ivoryStrip)
  for (let k = -5; k <= 5; k += 1) {
    if (k === -3 || k === 0 || k === 4) continue
    const sharp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.13), palette.pianoBlack)
    sharp.position.set(k * 0.115, 0.795, 0.9)
    piano.add(sharp)
  }

  // Three tapered legs + pedal lyre with brass pedals
  for (const [lx, lz] of [
    [-0.64, 0.8],
    [0.64, 0.8],
    [-0.28, -1.46],
  ] as [number, number][]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.036, 0.68, 8), palette.pianoBlack)
    leg.position.set(lx, 0.34, lz)
    piano.add(leg)
  }
  const lyre = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.06), palette.pianoBlack)
  lyre.position.set(0, 0.38, 0.76)
  const pedalBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.14), palette.brass)
  pedalBar.position.set(0, 0.12, 0.8)
  piano.add(lyre, pedalBar)

  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.4), palette.pianoBlack)
  bench.position.set(0, 0.48, 1.44)
  for (const bx of [-0.36, 0.36]) {
    for (const bz of [1.28, 1.6]) {
      const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.46, 6), palette.pianoBlack)
      bLeg.position.set(bx, 0.23, bz)
      piano.add(bLeg)
    }
  }

  piano.add(body, harp, lid, propStick, bench)
  return piano
}

/** 悬浮星图与爵士音符天穹（Planetarium 华尔兹投影）. */
export function createPlanetariumCanopy(palette: GriffithPalette) {
  const canopy = new THREE.Group()
  canopy.name = 'griffith-planetarium-canopy'

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.08, 8, 48), palette.brass)
  ringA.rotation.x = Math.PI / 2 - 0.24
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.07, 8, 42), palette.noteGold)
  ringB.rotation.x = Math.PI / 2 + 0.32
  ringB.rotation.y = 0.48
  canopy.add(ringA, ringB)

  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), palette.noteGold)
    star.position.set(Math.cos(a) * 13.5, Math.sin(a) * 3.1, Math.sin(a) * 12.8)
    canopy.add(star)
  }

  return canopy
}

function buildHollywoodLetterShapes(ch: string): THREE.Shape[] {
  const shapes: THREE.Shape[] = []
  const rect = (x0: number, y0: number, x1: number, y1: number) => {
    const s = new THREE.Shape()
    s.moveTo(x0, y0)
    s.lineTo(x1, y0)
    s.lineTo(x1, y1)
    s.lineTo(x0, y1)
    s.closePath()
    return s
  }

  if (ch === 'H') {
    shapes.push(rect(-0.98, -1.8, -0.52, 1.8), rect(0.52, -1.8, 0.98, 1.8), rect(-0.56, -0.24, 0.56, 0.24))
  } else if (ch === 'L') {
    shapes.push(rect(-0.82, -1.8, -0.34, 1.8), rect(-0.36, -1.8, 0.92, -1.32))
  } else if (ch === 'Y') {
    const s = new THREE.Shape()
    s.moveTo(-0.24, -1.8)
    s.lineTo(0.24, -1.8)
    s.lineTo(0.24, -0.1)
    s.lineTo(1.06, 1.8)
    s.lineTo(0.56, 1.8)
    s.lineTo(0, 0.42)
    s.lineTo(-0.56, 1.8)
    s.lineTo(-1.06, 1.8)
    s.lineTo(-0.24, -0.1)
    s.closePath()
    shapes.push(s)
  } else if (ch === 'W') {
    const s = new THREE.Shape()
    s.moveTo(-1.24, 1.8)
    s.lineTo(-0.78, 1.8)
    s.lineTo(-0.46, -0.75)
    s.lineTo(-0.18, 0.85)
    s.lineTo(0.18, 0.85)
    s.lineTo(0.46, -0.75)
    s.lineTo(0.78, 1.8)
    s.lineTo(1.24, 1.8)
    s.lineTo(0.72, -1.8)
    s.lineTo(0.28, -1.8)
    s.lineTo(0, -0.15)
    s.lineTo(-0.28, -1.8)
    s.lineTo(-0.72, -1.8)
    s.closePath()
    shapes.push(s)
  } else if (ch === 'O') {
    const outer = new THREE.Shape()
    outer.absellipse(0, 0, 0.96, 1.8, 0, Math.PI * 2, false, 0)
    const hole = new THREE.Path()
    hole.absellipse(0, 0, 0.5, 1.32, 0, Math.PI * 2, true, 0)
    outer.holes.push(hole)
    shapes.push(outer)
  } else if (ch === 'D') {
    const outer = new THREE.Shape()
    outer.moveTo(-0.88, -1.8)
    outer.lineTo(0.05, -1.8)
    outer.bezierCurveTo(0.98, -1.8, 0.98, 1.8, 0.05, 1.8)
    outer.lineTo(-0.88, 1.8)
    outer.closePath()
    const hole = new THREE.Path()
    hole.moveTo(-0.42, -1.32)
    hole.lineTo(-0.02, -1.32)
    hole.bezierCurveTo(0.52, -1.32, 0.52, 1.32, -0.02, 1.32)
    hole.lineTo(-0.42, 1.32)
    hole.closePath()
    outer.holes.push(hole)
    shapes.push(outer)
  }
  return shapes
}

/** 远山李山顶「HOLLYWOOD」经典九字母山脊标牌（真斜笔划 ExtrudeGeometry + 钢桁架斜撑）. */
export function createHollywoodSign(palette: GriffithPalette) {
  const sign = new THREE.Group()
  sign.name = 'hollywood-hills-sign'

  const letters = ['H', 'O', 'L', 'L', 'Y', 'W', 'O', 'O', 'D']
  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.24,
    bevelEnabled: false,
    curveSegments: 14,
  }

  letters.forEach((ch, idx) => {
    const lx = (idx - 4) * 3.1
    // Slight hillside stagger for authentic Mount Lee contour
    const ly = Math.sin(idx * 0.45) * 0.18
    const letterGroup = new THREE.Group()
    letterGroup.position.set(lx, ly, 0)

    const shapes = buildHollywoodLetterShapes(ch)
    for (const shape of shapes) {
      const geo = new THREE.ExtrudeGeometry(shape, extrudeOpts)
      const mesh = new THREE.Mesh(geo, palette.hollywoodWhite)
      mesh.position.z = -0.12
      letterGroup.add(mesh)
    }

    // Dual vertical steel stanchions + angled rear truss braces + horizontal tie bar
    for (const sx of [-0.48, 0.48]) {
      const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.4, 0.14), palette.iron)
      stanchion.position.set(sx, -0.65, -0.26)
      const rearBrace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), palette.iron)
      rearBrace.position.set(sx, -1.15, -1.1)
      rearBrace.rotation.x = 0.56
      letterGroup.add(stanchion, rearBrace)
    }
    const crossTie = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 0.12), palette.iron)
    crossTie.position.set(0, -0.45, -0.3)
    letterGroup.add(crossTie)

    sign.add(letterGroup)
  })

  return sign
}
