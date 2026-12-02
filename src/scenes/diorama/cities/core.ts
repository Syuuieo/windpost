import * as THREE from 'three'
import {
  buildForegroundDeck,
  buildSculptedPlinth,
  createMat,
  enableShadows,
  makeGlowSprite,
} from '../materials'
import { WORLD_SCALE } from '../../DioramaWorld'
import { createSoftParticleTexture } from './cityKit'
import { createPainterlyTextures } from '../../../engine/fx/painterlySky'
import type { DioramaBuilderCtx } from '../types'

function createSeededRand(seedInit: number) {
  let seed = seedInit
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

/** 生成钛金耐压舱壁的铆接装甲板法线与粗糙度贴图（无 DOM 环境自动回退为 null）。 */
function createTitaniumHullTextures(): {
  normalMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
} | null {
  if (typeof document === 'undefined') return null
  const size = 256
  const height = new Float32Array(size * size)
  const rough = new Float32Array(size * size)

  const cols = 4
  const rows = 4
  const cellW = size / cols
  const cellH = size / rows

  for (let y = 0; y < size; y += 1) {
    const row = Math.floor(y / cellH)
    const ly = y - row * cellH
    for (let x = 0; x < size; x += 1) {
      // 交错装甲板接缝
      const xShift = (row % 2) * (cellW * 0.5)
      const sx = (x + xShift) % size
      const col = Math.floor(sx / cellW)
      const lx = sx - col * cellW

      const idx = y * size + x
      const edgeDist = Math.min(lx, cellW - 1 - lx, ly, cellH - 1 - ly)
      // 金属拉丝微纹理
      const brush = Math.sin(y * 0.85 + col * 1.7) * 0.025 + Math.cos(x * 0.25) * 0.012
      let h = 0.55 + brush
      let r = 0.32 + (row % 2) * 0.03 + brush * 0.6

      // 凹陷装甲板接缝
      if (edgeDist < 2.2) {
        const seam = 1 - edgeDist / 2.2
        h -= seam * 0.36
        r += seam * 0.42
      } else if (edgeDist > 4.5 && edgeDist < 8.5) {
        // 沿板边分布的半球形铆钉
        const step = 16
        const rx = Math.round(lx / step) * step
        const ry = Math.round(ly / step) * step
        const dRivet = Math.hypot(lx - rx, ly - ry)
        if (dRivet < 2.6) {
          const bump = Math.sqrt(Math.max(0, 1 - (dRivet / 2.6) ** 2))
          h += bump * 0.34
          r -= bump * 0.14
        }
      }

      height[idx] = THREE.MathUtils.clamp(h, 0, 1)
      rough[idx] = THREE.MathUtils.clamp(r, 0.14, 0.88)
    }
  }

  const nCanvas = document.createElement('canvas')
  nCanvas.width = size
  nCanvas.height = size
  const nCtx = nCanvas.getContext('2d')!
  const nImg = nCtx.createImageData(size, size)

  const rCanvas = document.createElement('canvas')
  rCanvas.width = size
  rCanvas.height = size
  const rCtx = rCanvas.getContext('2d')!
  const rImg = rCtx.createImageData(size, size)

  const strength = 3.2
  for (let y = 0; y < size; y += 1) {
    const ym = (y - 1 + size) % size
    const yp = (y + 1) % size
    for (let x = 0; x < size; x += 1) {
      const xm = (x - 1 + size) % size
      const xp = (x + 1) % size
      const dx = (height[y * size + xp] - height[y * size + xm]) * strength
      const dy = (height[yp * size + x] - height[ym * size + x]) * strength
      const invLen = 1 / Math.hypot(dx, dy, 1)
      const p = (y * size + x) * 4
      nImg.data[p] = Math.round((-dx * invLen * 0.5 + 0.5) * 255)
      nImg.data[p + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255)
      nImg.data[p + 2] = Math.round((invLen * 0.5 + 0.5) * 255)
      nImg.data[p + 3] = 255

      const rv = Math.round(rough[y * size + x] * 255)
      rImg.data[p] = rv
      rImg.data[p + 1] = rv
      rImg.data[p + 2] = rv
      rImg.data[p + 3] = 255
    }
  }
  nCtx.putImageData(nImg, 0, 0)
  rCtx.putImageData(rImg, 0, 0)

  const normalMap = new THREE.CanvasTexture(nCanvas)
  normalMap.wrapS = THREE.RepeatWrapping
  normalMap.wrapT = THREE.RepeatWrapping
  normalMap.repeat.set(3, 2)
  normalMap.needsUpdate = true

  const roughnessMap = new THREE.CanvasTexture(rCanvas)
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(3, 2)
  roughnessMap.needsUpdate = true

  return { normalMap, roughnessMap }
}

/** 构造落日六号领航员林微的弧线风衣剪影（保持 0.7m 局部身高以通过真实比例校验）。 */
function createLinWeiSilhouette(
  disposableGeos: THREE.BufferGeometry[],
  disposableMats: THREE.Material[],
): THREE.Group {
  const grp = new THREE.Group()
  grp.name = 'human-scale-silhouette'

  const coatMat = createMat('#dfe6f0', { roughness: 0.72, metalness: 0.08 })
  const trimMat = createMat('#ffbe66', { emissive: '#b86818', emissiveIntensity: 0.25, roughness: 0.65 })
  const skinMat = createMat('#f4d2b8', { roughness: 0.76 })
  const bootMat = createMat('#272e3a', { roughness: 0.85, metalness: 0.15 })
  const capMat = createMat('#f2c28b', { roughness: 0.68 })
  disposableMats.push(coatMat, trimMat, skinMat, bootMat, capMat)

  // 优雅收腰与摆裙曲线风衣（LatheGeometry）
  const coatProfile = [
    new THREE.Vector2(0.001, 0.14),
    new THREE.Vector2(0.145, 0.145),
    new THREE.Vector2(0.132, 0.22),
    new THREE.Vector2(0.105, 0.31),
    new THREE.Vector2(0.078, 0.39),
    new THREE.Vector2(0.096, 0.47),
    new THREE.Vector2(0.088, 0.52),
    new THREE.Vector2(0.056, 0.548),
    new THREE.Vector2(0.001, 0.55),
  ]
  const coatGeo = new THREE.LatheGeometry(coatProfile, 18)
  disposableGeos.push(coatGeo)
  const coat = new THREE.Mesh(coatGeo, coatMat)
  grp.add(coat)

  // 双腿与深色探险靴
  const legGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.17, 8)
  disposableGeos.push(legGeo)
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, bootMat)
    leg.position.set(side * 0.048, 0.085, 0)
    grp.add(leg)
  }

  // 双臂（右臂微抬指向全息草原）
  const armGeo = new THREE.CylinderGeometry(0.025, 0.032, 0.24, 8)
  disposableGeos.push(armGeo)
  const leftArm = new THREE.Mesh(armGeo, coatMat)
  leftArm.position.set(-0.108, 0.41, 0.01)
  leftArm.rotation.z = -0.14
  const rightArm = new THREE.Mesh(armGeo, coatMat)
  rightArm.position.set(0.108, 0.43, 0.05)
  rightArm.rotation.set(-0.42, 0, 0.18)
  grp.add(leftArm, rightArm)

  // 暖金围巾领口与腰带
  const scarfGeo = new THREE.TorusGeometry(0.062, 0.018, 8, 16)
  const beltGeo = new THREE.TorusGeometry(0.081, 0.011, 6, 18)
  disposableGeos.push(scarfGeo, beltGeo)
  const scarf = new THREE.Mesh(scarfGeo, trimMat)
  scarf.rotation.x = Math.PI / 2
  scarf.position.y = 0.542
  const belt = new THREE.Mesh(beltGeo, trimMat)
  belt.rotation.x = Math.PI / 2
  belt.position.y = 0.39
  grp.add(scarf, belt)

  // 头部与探险帽
  const headGeo = new THREE.SphereGeometry(0.071, 14, 10)
  const capGeo = new THREE.CylinderGeometry(0.078, 0.086, 0.042, 14)
  disposableGeos.push(headGeo, capGeo)
  const head = new THREE.Mesh(headGeo, skinMat)
  head.position.y = 0.625
  const cap = new THREE.Mesh(capGeo, capMat)
  cap.position.y = 0.688
  grp.add(head, cap)

  grp.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(grp)
  const height = box.getSize(new THREE.Vector3()).y
  const scale = 0.7 / Math.max(0.001, height)
  grp.scale.setScalar(scale)
  grp.position.y = -box.min.y * scale
  grp.userData.realScaleHeight = 0.7
  return grp
}

/**
 * 9. 地心深处 · 落日六号耐压舱
 * 建筑：炽热铁镍熔岩对流海、剖面球形钛金耐压舱「SUNSET-06」、三道倾斜旋转金色中微子环、舱内全息草原野花投影
 * 唤醒：3/3 后爆发地核 360 GPa 金色双搏心跳冲击波与全息草原金光微粒
 */
export function buildCore(ctx: DioramaBuilderCtx) {
  buildSculptedPlinth(ctx, {
    topColor: '#1b141d',
    sideColor: '#2a1f28',
    stoneColor: '#17141b',
    skipPlaza: true,
    horizonStyle: 'cavern',
    horizonAccent: '#ffba66',
    horizonVariant: 'core',
  })
  buildForegroundDeck(ctx, {
    kind: 'stone',
    x: 0.35,
    width: 3.6,
    shoreZ: 2.0,
    frontZ: 4.5,
    color: '#353943',
    edgeColor: '#1d2731',
    rail: 'metal',
  })

  const g = new THREE.Group()
  ctx.group.add(g)
  ctx.setFramingView?.({ pos: [1.2, 2.5, 8.2], look: [0, 3.2, -0.5], fov: 50 })

  const pTex = createPainterlyTextures()
  const hullTextures = createTitaniumHullTextures()
  const softDotTex = createSoftParticleTexture('dot')
  const disposableGeos: THREE.BufferGeometry[] = []
  const disposableMats: THREE.Material[] = []
  ctx.addDisposeHook?.(() => {
    pTex.dispose()
    hullTextures?.normalMap.dispose()
    hullTextures?.roughnessMap.dispose()
    disposableGeos.forEach((geo) => geo.dispose())
    disposableMats.forEach((mat) => mat.dispose())
  })

  // 1. 坚固的钛金观景栈桥护栏与延展平台（防止 Walk Mode 悬空断层）
  const catwalkPostMat = createMat('#2f3946', { metalness: 0.78, roughness: 0.34 })
  const catwalkRailMat = createMat('#667486', { metalness: 0.82, roughness: 0.28 })
  const catwalkBeaconMat = createMat('#ffcf78', { emissive: '#ff962e', emissiveIntensity: 1.35 })
  const catwalkDeckMat = createMat('#262b35', { metalness: 0.55, roughness: 0.58 })
  const obsidianRockMat = new THREE.MeshStandardMaterial({
    color: '#281d26',
    roughness: 0.88,
    metalness: 0.14,
  })
  disposableMats.push(obsidianRockMat)

  const catwalkApron = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 4.5), catwalkDeckMat)
  catwalkApron.position.set(0.35, 0.04, 6.75)
  g.add(catwalkApron)

  const addCatwalkRailSpan = (x0: number, z0: number, x1: number, z1: number, height = 0.68, baseY = 0.13) => {
    const dx = x1 - x0
    const dz = z1 - z0
    const len = Math.hypot(dx, dz)
    if (len < 0.15) return
    const angle = Math.atan2(dx, dz)
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, len), catwalkRailMat)
    topBar.position.set(cx, baseY + height, cz)
    topBar.rotation.y = angle
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.032, len), catwalkRailMat)
    midBar.position.set(cx, baseY + height * 0.54, cz)
    midBar.rotation.y = angle
    const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.09, len), catwalkPostMat)
    kickPlate.position.set(cx, baseY + 0.045, cz)
    kickPlate.rotation.y = angle
    g.add(topBar, midBar, kickPlate)

    const stanchionCount = Math.max(2, Math.round(len / 0.85))
    for (let i = 0; i <= stanchionCount; i += 1) {
      const t = i / stanchionCount
      const px = x0 + dx * t
      const pz = z0 + dz * t
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, height, 0.075), catwalkPostMat)
      post.position.set(px, baseY + height * 0.5, pz)
      g.add(post)
      if (i % 2 === 0) {
        const marker = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.048), catwalkBeaconMat)
        marker.position.set(px, baseY + height + 0.035, pz)
        g.add(marker)
      }
    }
  }
  // 观景平台三面坚固工业护栏（前方护栏略低以保持 Walk Mode 球舱视野通透）
  addCatwalkRailSpan(-1.45, 2.0, 2.15, 2.0, 0.54)
  addCatwalkRailSpan(-1.45, 2.0, -1.45, 3.8, 0.68)
  addCatwalkRailSpan(2.15, 2.0, 2.15, 3.8, 0.68)
  addCatwalkRailSpan(-2.45, 4.5, -2.45, 8.95, 0.72, 1.15)
  addCatwalkRailSpan(3.15, 4.5, 3.15, 8.95, 0.72, 1.15)
  addCatwalkRailSpan(-2.45, 8.95, 3.15, 8.95, 0.72, 1.15)

  // 架空钛金观景栈道：登舱台阶 + 抬升平台（漫步在熔岩海之上的工业步道）
  const boardingStep = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.64, 0.7), catwalkDeckMat)
  boardingStep.position.set(0.35, 0.32, 4.15)
  boardingStep.receiveShadow = true
  g.add(boardingStep)

  const apronTopY = 1.15
  const catwalkApronElevated = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 4.5), catwalkDeckMat)
  catwalkApronElevated.position.set(0.35, apronTopY - 0.09, 6.75)
  catwalkApronElevated.receiveShadow = true
  g.add(catwalkApronElevated)
  for (const cx of [-2.2, -0.9, 0.35, 1.6, 2.9]) {
    for (const cz of [5.1, 6.75, 8.4]) {
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, apronTopY - 0.18, 8), catwalkPostMat)
      column.position.set(cx, (apronTopY - 0.18) * 0.5, cz)
      g.add(column)
    }
  }

  // 漫步地形采样器：将世界坐标换算回局部坐标，支持无悬空/无穿模踏上外环观测栈道与梯台
  ctx.setWalkHeightSampler?.((wx, wz) => {
    const x = wx / WORLD_SCALE
    const z = wz / WORLD_SCALE
    if (x >= -2.45 && x <= 3.15 && z >= 4.5 && z <= 9.0) return (apronTopY - 0.02) * WORLD_SCALE
    if (x >= -2.45 && x <= 3.15 && z >= 3.8 && z < 4.5) return 0.64 * WORLD_SCALE
    if (x >= -1.45 && x <= 2.15 && z >= 2.0 && z < 3.8) return 0.13 * WORLD_SCALE
    // 环形外环栈道（×2 扩图）：围绕耐压舱的钛金观测环
    const rr = Math.hypot(x, z + 0.15)
    if (rr >= 5.55 && rr <= 7.35) return (apronTopY - 0.02) * WORLD_SCALE
    return null
  })

  // 环形外环观测栈道（×2 扩图）：围绕球舱的钛金观测环 + 支撑柱 + 环形护栏 + 观测舱
  const outerRing = new THREE.Group()
  outerRing.name = 'outer-observation-ring'
  const ringSegments = 14
  for (let i = 0; i < ringSegments; i += 1) {
    const a = (i / ringSegments) * Math.PI * 2
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.18, 3.1),
      catwalkDeckMat,
    )
    seg.position.set(Math.cos(a) * 6.45, apronTopY - 0.09, -0.15 + Math.sin(a) * 6.45)
    seg.rotation.y = -a + Math.PI / 2
    outerRing.add(seg)
    // 支撑柱（插入岩浆海）
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.15, apronTopY - 0.18, 8),
      catwalkPostMat,
    )
    column.position.set(Math.cos(a) * 6.45, (apronTopY - 0.18) * 0.5, -0.15 + Math.sin(a) * 6.45)
    outerRing.add(column)
    // 内外护栏立柱与琥珀信标
    if (i % 2 === 0) {
      for (const side of [-1.15, 1.15]) {
        const px = Math.cos(a) * (6.45 + side)
        const pz = -0.15 + Math.sin(a) * (6.45 + side)
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.66, 0.07), catwalkPostMat)
        post.position.set(px, apronTopY + 0.3, pz)
        outerRing.add(post)
        if (i % 4 === 0) {
          const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.05), catwalkBeaconMat)
          beacon.position.set(px, apronTopY + 0.66, pz)
          outerRing.add(beacon)
        }
      }
    }
  }
  // 环形护栏横杆（内外两圈细管）
  const railRingMat = createMat('#667486', { metalness: 0.82, roughness: 0.28 })
  for (const rr of [5.35, 7.55]) {
    const railRing = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.032, 6, 64), railRingMat)
    railRing.rotation.x = Math.PI / 2
    railRing.position.set(0, apronTopY + 0.62, -0.15)
    outerRing.add(railRing)
  }
  g.add(outerRing)

  // 外环观测舱：测微子望远镜 + 中微子计数屏（第 5 段奇遇触发点）
  const obsPod = new THREE.Group()
  obsPod.name = 'outer-observatory-pod'
  obsPod.position.set(-6.45, apronTopY, -0.15)
  const podBase = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.22, 10), catwalkDeckMat)
  podBase.position.y = 0.11
  const telescopeBody = new THREE.Group()
  telescopeBody.position.y = 0.62
  const scopeMount = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.55, 10), catwalkPostMat)
  scopeMount.position.y = 0.1
  const scopeTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.09, 0.85, 12),
    createMat('#d4b26a', { metalness: 0.82, roughness: 0.24 }),
  )
  scopeTube.rotation.z = Math.PI / 2.6
  scopeTube.rotation.x = 0.35
  scopeTube.position.set(0.18, 0.42, 0.12)
  const scopeLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 8),
    createMat('#8ef2de', { emissive: '#3cd8c4', emissiveIntensity: 1.35 }),
  )
  scopeLens.position.set(-0.24, 0.72, 0.24)
  const scopeHalo = makeGlowSprite(ctx.textures.glowHalo, '#6fe8d8', 1.3, 0.55)
  scopeHalo.position.set(-0.24, 0.72, 0.24)
  telescopeBody.add(scopeMount, scopeTube, scopeLens, scopeHalo)
  const counterScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.34, 0.03),
    createMat('#8ef2de', { emissive: '#2cc2b0', emissiveIntensity: 1.0 }),
  )
  counterScreen.position.set(-0.55, 0.5, 0.1)
  counterScreen.rotation.y = 0.6
  obsPod.add(podBase, telescopeBody, counterScreen)
  g.add(obsPod)

  // 奇遇：外环观测台——望远镜对准地核，中微子计数爆发
  ctx.registerInteractive(obsPod, {
    encounterId: 'observatory',
    focusPoint: new THREE.Vector3(-6.45, apronTopY + 1.0, -0.15),
    onClick: () => {
      scopeLens.material.emissiveIntensity = 2.6
      scopeHalo.material.opacity = 0.95
      counterScreen.material.emissiveIntensity = 2.4
      resonanceBoost = Math.max(resonanceBoost, 1.6)
      ctx.setWaterBio(0.7)
      ctx.discoverEncounter('observatory')
      return { label: '望远镜对准地核，中微子计数器替她数着星星', sfx: 'star' }
    },
  })

  // 栈桥底部工字钢桁架与四角琥珀警示灯塔（Amber Warning Beacons）
  for (const bx of [-1.25, 0.35, 1.95]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 4.4), catwalkPostMat)
    beam.position.set(bx, 0.04, 6.75)
    g.add(beam)
  }
  const warningBeacons: { mat: THREE.MeshStandardMaterial; halo: THREE.Sprite; phase: number }[] = []
  const warnCoords: [number, number][] = [
    [-1.45, 2.0],
    [2.15, 2.0],
    [-2.45, 4.5],
    [3.15, 4.5],
  ]
  warnCoords.forEach(([wx, wz], idx) => {
    const wMat = createMat('#ffcf70', { emissive: '#ff8a18', emissiveIntensity: 1.5 })
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.08, 10), catwalkPostMat)
    housing.position.set(wx, 0.85, wz)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), wMat)
    dome.position.set(wx, 0.91, wz)
    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.1, 8, 1, true),
      new THREE.MeshStandardMaterial({ color: '#2a313c', metalness: 0.8, roughness: 0.3, wireframe: true }),
    )
    cage.position.set(wx, 0.91, wz)
    const wHalo = makeGlowSprite(ctx.textures.glowHalo, '#ffa438', 0.62, 0.55)
    wHalo.position.set(wx, 0.92, wz)
    g.add(housing, dome, cage, wHalo)
    warningBeacons.push({ mat: wMat, halo: wHalo, phase: idx * 1.4 })
  })

  // 环绕岩浆海的层叠玄武岩柱与晶簇尖塔群（Layered Basalt / Crystalline Cavern Spires）
  const obsidianSpireMat = createMat('#18111c', { roughness: 0.36, metalness: 0.28, flatShading: true })
  const basaltStepMat = createMat('#241a28', { roughness: 0.56, metalness: 0.18, flatShading: true })
  const geodeCrystalMat = createMat('#ffba66', {
    emissive: '#ff7d1a',
    emissiveIntensity: 1.15,
    transparent: true,
    opacity: 0.88,
    roughness: 0.14,
    flatShading: true,
  })
  const fissureGlowMat = createMat('#ff9430', { emissive: '#ff6614', emissiveIntensity: 1.35 })

  const basaltBaseGeo = new THREE.CylinderGeometry(0.68, 1.0, 0.28, 6)
  const basaltMidGeo = new THREE.CylinderGeometry(0.48, 0.72, 0.44, 6)
  const basaltTopGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.52, 0.02),
      new THREE.Vector2(0.42, 0.48),
      new THREE.Vector2(0.24, 0.82),
      new THREE.Vector2(0.001, 1.0),
    ],
    6,
  )
  const crystalShardGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.14, 0.12),
      new THREE.Vector2(0.11, 0.72),
      new THREE.Vector2(0.001, 1.0),
    ],
    6,
  )
  disposableGeos.push(basaltBaseGeo, basaltMidGeo, basaltTopGeo, crystalShardGeo)

  const geodeSpireSpecs: [number, number, number, number, number][] = [
    [-4.3, -2.6, 0.78, 3.8, 0.14],
    [-3.4, -3.5, 0.64, 2.9, -0.18],
    [-4.8, 0.4, 0.72, 3.2, 0.12],
    [4.4, -2.5, 0.82, 4.0, -0.15],
    [3.5, -3.6, 0.66, 2.8, 0.16],
    [4.9, 0.6, 0.7, 3.1, -0.12],
    [-2.4, -4.6, 0.74, 3.5, 0.08],
    [2.5, -4.5, 0.76, 3.6, -0.1],
  ]
  geodeSpireSpecs.forEach(([sx, sz, rad, h, tilt], idx) => {
    const spireGrp = new THREE.Group()
    spireGrp.position.set(sx, -0.02, sz)
    spireGrp.rotation.z = tilt
    spireGrp.rotation.y = idx * 0.75

    // 层叠六棱玄武岩底座与主尖塔
    const tierBase = new THREE.Mesh(basaltBaseGeo, basaltStepMat)
    tierBase.scale.set(rad * 1.15, h * 0.35, rad * 1.15)
    tierBase.position.y = h * 0.14
    const tierMid = new THREE.Mesh(basaltMidGeo, obsidianSpireMat)
    tierMid.scale.set(rad * 0.96, h * 0.48, rad * 0.96)
    tierMid.position.y = h * 0.36
    tierMid.rotation.y = 0.25
    const mainPeak = new THREE.Mesh(basaltTopGeo, obsidianSpireMat)
    mainPeak.scale.set(rad * 0.88, h * 0.62, rad * 0.88)
    mainPeak.position.y = h * 0.42
    spireGrp.add(tierBase, tierMid, mainPeak)

    // 伴生次级玄武岩柱
    const subCol = new THREE.Mesh(basaltTopGeo, basaltStepMat)
    subCol.scale.set(rad * 0.56, h * 0.58, rad * 0.56)
    subCol.position.set(rad * 0.52, h * 0.04, rad * 0.28)
    subCol.rotation.z = -0.26
    const subCol2 = new THREE.Mesh(basaltMidGeo, obsidianSpireMat)
    subCol2.scale.set(rad * 0.48, h * 0.55, rad * 0.48)
    subCol2.position.set(-rad * 0.46, h * 0.14, -rad * 0.22)
    subCol2.rotation.z = 0.22
    spireGrp.add(subCol, subCol2)

    // 嵌入岩层的双锥六棱发光晶簇
    for (let c = 0; c < 4; c += 1) {
      const crystal = new THREE.Mesh(crystalShardGeo, geodeCrystalMat)
      const cScale = 0.8 + (c % 2) * 0.35
      crystal.scale.set(cScale, 0.48 + (c % 3) * 0.2, cScale)
      crystal.position.set(
        (c % 2 === 0 ? -1 : 1) * rad * 0.38,
        0.48 + c * 0.4,
        rad * 0.34,
      )
      crystal.rotation.set(0.45, c * 0.8, (c % 2 === 0 ? 1 : -1) * 0.42)
      spireGrp.add(crystal)
    }
    g.add(spireGrp)
  })

  // 岩浆海周缘的玄武岩熔壳台地与发光对流裂隙（Magma Convection Fissures）
  const crustPlates: [number, number, number, number][] = [
    [-3.1, -1.3, 1.5, 0.4],
    [3.2, -1.1, 1.6, -0.5],
    [-3.3, 1.4, 1.3, 0.9],
    [3.4, 1.5, 1.4, -0.8],
  ]
  crustPlates.forEach(([px, pz, sc, rot]) => {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(sc * 0.82, sc, 0.18, 7), obsidianRockMat)
    plate.position.set(px, 0.02, pz)
    plate.rotation.y = rot
    const fissureA = new THREE.Mesh(new THREE.BoxGeometry(sc * 1.15, 0.04, 0.075), fissureGlowMat)
    fissureA.position.set(px, 0.11, pz)
    fissureA.rotation.y = rot + 0.35
    const fissureB = new THREE.Mesh(new THREE.BoxGeometry(sc * 0.78, 0.04, 0.06), fissureGlowMat)
    fissureB.position.set(px + 0.12, 0.11, pz - 0.08)
    fissureB.rotation.y = rot - 0.65
    g.add(plate, fissureA, fissureB)
  })

  // 平台外侧黑曜石熔岩礁石群
  const randCoreRock = createSeededRand(5501)
  for (let i = 0; i < 12; i += 1) {
    const side = i < 6 ? -1 : 1
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + randCoreRock() * 0.45, 0), obsidianRockMat)
    rock.scale.set(1.3, 0.72, 1.1)
    rock.position.set(side * (3.5 + randCoreRock() * 2.4), 0.12, 2.4 + (i % 6) * 1.15)
    rock.rotation.set(randCoreRock() * 0.5, randCoreRock() * Math.PI, randCoreRock() * 0.5)
    g.add(rock)
  }

  // 前景耐压观景台近景：低矮检修盖与实体舱压表，不遮挡球舱剖面
  const deckServiceMat = createMat('#46515e', { metalness: 0.76, roughness: 0.34 })
  const deckInsetMat = createMat('#151d27', { metalness: 0.42, roughness: 0.62 })
  const deckBoltMat = createMat('#a5afb8', { metalness: 0.82, roughness: 0.26 })
  const serviceHatch = new THREE.Group()
  serviceHatch.position.set(-0.82, 0.13, 3.05)
  const hatchInset = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.018, 0.46), deckInsetMat)
  hatchInset.position.y = 0.009
  const hatchPlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 0.38), deckServiceMat)
  hatchPlate.position.y = 0.028
  serviceHatch.add(hatchInset, hatchPlate)
  for (const hx of [-0.23, 0.23]) {
    for (const hz of [-0.15, 0.15]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 6), deckBoltMat)
      bolt.position.set(hx, 0.047, hz)
      serviceHatch.add(bolt)
    }
  }
  g.add(serviceHatch)

  const pressureGauge = new THREE.Group()
  pressureGauge.position.set(2.13, 0.52, 2.72)
  const gaugeCase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.065, 20), deckServiceMat)
  gaugeCase.rotation.x = Math.PI / 2
  const gaugeFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.041, 24),
    createMat('#d4d0bd', { roughness: 0.72 }),
  )
  gaugeFace.position.z = 0.036
  const gaugeNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.038, 0.008), deckInsetMat)
  gaugeNeedle.position.set(0.012, 0.014, 0.043)
  gaugeNeedle.rotation.z = -0.55
  pressureGauge.add(gaugeCase, gaugeFace, gaugeNeedle)
  g.add(pressureGauge)

  // 自定义 GLSL 熔融铁镍对流岩浆海
  const lavaUniforms = {
    uTime: { value: 0 },
    uPulsePos: { value: new THREE.Vector2(0, 0) },
    uPulseAge: { value: 8 },
    uEnergy: { value: 0.38 },
    uFogColor: { value: new THREE.Color('#3c1b1b') },
    uFadeRadius: { value: 56 },
  }
  const lavaMat = new THREE.ShaderMaterial({
    uniforms: lavaUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uPulsePos;
      uniform float uPulseAge;
      varying vec3 vWorld;
      void main() {
        vec3 p = position;
        float swell = sin(p.x * 1.6 + uTime * 1.2) * cos(p.z * 1.5 - uTime * 0.9) * 0.055;
        vec4 w0 = modelMatrix * vec4(p, 1.0);
        float d = length(w0.xz - uPulsePos);
        float wave = sin((d - uPulseAge * 3.2) * 10.0) * exp(-abs(d - uPulseAge * 3.2) * 2.4) * exp(-uPulseAge * 1.1) * 0.07;
        p.y += swell + wave;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uPulsePos;
      uniform float uPulseAge;
      uniform float uEnergy;
      uniform vec3 uFogColor;
      uniform float uFadeRadius;
      varying vec3 vWorld;

      void main() {
        vec2 p = vWorld.xz * 0.72;
        float f1 = sin(p.x * 2.2 + uTime * 0.55 + cos(p.y * 2.1 - uTime * 0.42));
        float f2 = cos(p.y * 2.8 - uTime * 0.48 + sin(p.x * 2.6 + uTime * 0.6));
        float f3 = sin((p.x + p.y) * 3.6 + uTime * 0.72);
        float conv = clamp((f1 * 0.42 + f2 * 0.38 + f3 * 0.2) * 0.5 + 0.5, 0.0, 1.0);

        float crack = smoothstep(0.32, 0.86, conv);
        float hotCore = smoothstep(0.66, 0.98, conv + uEnergy * 0.16);

        vec3 crust = vec3(0.09, 0.05, 0.07);
        vec3 magma = vec3(0.84, 0.25, 0.06);
        vec3 gold = vec3(1.0, 0.68, 0.22);
        vec3 whiteHot = vec3(1.0, 0.94, 0.76);

        vec3 col = mix(crust, magma, crack);
        col = mix(col, gold, hotCore * (0.72 + uEnergy * 0.35));
        col += whiteHot * pow(hotCore, 3.0) * (0.45 + uEnergy * 0.65);

        float d = length(vWorld.xz - uPulsePos);
        float shock = smoothstep(0.32, 0.0, abs(d - uPulseAge * 3.2)) * exp(-uPulseAge * 1.15);
        col += vec3(1.0, 0.86, 0.5) * shock * 0.95;

        float radialGlow = 1.0 - smoothstep(0.6, 3.8, length(vWorld.xz));
        col += vec3(0.35, 0.14, 0.04) * radialGlow * (0.5 + uEnergy * 0.6);

        float horizonFade = smoothstep(22.0, uFadeRadius, length(vWorld.xz));
        col = mix(col, uFogColor, horizonFade);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  const lavaGeo = new THREE.PlaneGeometry(66, 66, 72, 72)
  lavaGeo.rotateX(-Math.PI / 2)
  const lavaMesh = new THREE.Mesh(lavaGeo, lavaMat)
  lavaMesh.position.y = -0.04
  lavaMesh.receiveShadow = true
  g.add(lavaMesh)

  ctx.bindWater(
    (rx, rz) => {
      lavaUniforms.uPulsePos.value.set(rx, rz)
      lavaUniforms.uPulseAge.value = 0
    },
    (bio) => {
      lavaUniforms.uEnergy.value = Math.max(0.38, bio)
    },
    (fogHex) => {
      lavaUniforms.uFogColor.value.set(fogHex)
    },
  )
  // 奇遇：熔岩心跳 —— 走近熔融铁镍海轻点岩流，聆听行星最深处的呼吸
  ctx.registerInteractive(lavaMesh, {
    encounterId: 'lava',
    focusPoint: new THREE.Vector3(-2.4, 0.3, -2.2),
    onClick: (pt) => {
      const ripplePoint = pt ? ctx.group.worldToLocal(pt.clone()) : null
      ctx.triggerRipple(ripplePoint?.x ?? 0, ripplePoint?.z ?? 0)
      coreEnergyTarget = Math.max(coreEnergyTarget, 0.78)
      resonanceBoost = Math.max(resonanceBoost, 1.4)
      ctx.discoverEncounter('lava')
      return { label: '岩浆翻涌如潮汐，这是行星最深处的呼吸', sfx: 'ripple' }
    },
  })

  // 65 颗缓慢上升的岩浆余烬
  const emberCount = 65
  const emberPos = new Float32Array(emberCount * 3)
  const emberCol = new Float32Array(emberCount * 3)
  const emberSpd = new Float32Array(emberCount)
  const emberPalette = [new THREE.Color('#ff8830'), new THREE.Color('#ffd076'), new THREE.Color('#fff2c4')]
  for (let i = 0; i < emberCount; i += 1) {
    emberPos[i * 3] = (Math.random() - 0.5) * 6.4
    emberPos[i * 3 + 1] = Math.random() * 5.2
    emberPos[i * 3 + 2] = (Math.random() - 0.5) * 6.4
    emberSpd[i] = 0.45 + Math.random() * 0.8
    const c = emberPalette[i % emberPalette.length]
    emberCol[i * 3] = c.r
    emberCol[i * 3 + 1] = c.g
    emberCol[i * 3 + 2] = c.b
  }
  const emberGeo = new THREE.BufferGeometry()
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3))
  emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3))
  const emberMat = new THREE.PointsMaterial({
    map: softDotTex,
    size: 0.11,
    vertexColors: true,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  })
  const embers = new THREE.Points(emberGeo, emberMat)
  g.add(embers)

  // 「落日六号 SUNSET-06」剖面球形钛金深地耐压舱（悬浮于熔岩海上方）
  const vesselGroup = new THREE.Group()
  vesselGroup.position.set(0, 1.85, -0.15)

  const titaniumOuter = createMat('#5a677d', {
    metalness: 0.78,
    roughness: 0.32,
    side: THREE.DoubleSide,
    ...(hullTextures
      ? {
          normalMap: hullTextures.normalMap,
          normalScale: new THREE.Vector2(0.55, 0.55),
          roughnessMap: hullTextures.roughnessMap,
        }
      : {}),
  })
  const titaniumInner = createMat('#273246', {
    metalness: 0.62,
    roughness: 0.42,
    side: THREE.BackSide,
    ...(hullTextures
      ? {
          normalMap: hullTextures.normalMap,
          normalScale: new THREE.Vector2(0.28, 0.28),
        }
      : {}),
  })
  const brassHullMat = createMat('#e5b974', {
    emissive: '#b56e20',
    emissiveIntensity: 0.28,
    metalness: 0.82,
    roughness: 0.24,
  })

  // 正面向 +Z 敞开的球面剖面壳体（phi=PI/2 处开口 ±0.82 rad，完整展露舱内全息草原！）
  const phiStart = Math.PI * 0.5 + 0.82
  const phiLength = Math.PI * 2 - 1.64
  const outerHull = new THREE.Mesh(
    new THREE.SphereGeometry(1.52, 32, 24, phiStart, phiLength, 0.12, Math.PI * 0.86),
    titaniumOuter,
  )
  const innerHull = new THREE.Mesh(
    new THREE.SphereGeometry(1.44, 28, 20, phiStart, phiLength, 0.14, Math.PI * 0.82),
    titaniumInner,
  )
  vesselGroup.add(outerHull, innerHull)

  // 剖面舱口深凹环形耐压视窗框（Recessed Circular Viewport）+ 铆接赤道环 + 外部结构加强肋
  const viewportOuterFlange = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.072, 12, 36), brassHullMat)
  viewportOuterFlange.position.z = 1.0
  const viewportRecessCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.06, 0.18, 32, 1, true),
    createMat('#2a3444', { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }),
  )
  viewportRecessCollar.rotation.x = Math.PI / 2
  viewportRecessCollar.position.z = 0.94
  const viewportInnerRim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.036, 10, 36), titaniumOuter)
  viewportInnerRim.position.z = 0.87
  vesselGroup.add(viewportOuterFlange, viewportRecessCollar, viewportInnerRim)

  const rivetMat = createMat('#f2cf8d', { metalness: 0.86, roughness: 0.22 })
  for (let b = 0; b < 16; b += 1) {
    const a = (b / 16) * Math.PI * 2
    const flangeBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), rivetMat)
    flangeBolt.rotation.x = Math.PI / 2
    flangeBolt.position.set(Math.cos(a) * 1.16, Math.sin(a) * 1.16, 1.06)
    vesselGroup.add(flangeBolt)
  }

  // 铆接赤道耐压环（Riveted Equatorial Collar）
  const eqBand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.56, 1.56, 0.16, 40, 1, true, phiStart, phiLength),
    titaniumOuter,
  )
  const eqBelt = new THREE.Mesh(new THREE.TorusGeometry(1.57, 0.042, 8, 40, phiLength), brassHullMat)
  eqBelt.rotation.x = Math.PI / 2
  eqBelt.rotation.z = -phiStart
  vesselGroup.add(eqBand, eqBelt)
  for (let rv = 0; rv < 24; rv += 1) {
    const a = phiStart + (rv / 23) * phiLength
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), rivetMat)
    rivet.position.set(Math.sin(a) * 1.58, 0.055, Math.cos(a) * 1.58)
    const rivetLow = rivet.clone()
    rivetLow.position.y = -0.055
    vesselGroup.add(rivet, rivetLow)
  }

  // 外部经向结构加强肋（External Structural Ribs）
  for (const ribAngle of [-2.4, -1.65, 1.65, 2.4]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.036, 8, 28, Math.PI * 0.84), titaniumOuter)
    rib.rotation.y = ribAngle
    rib.rotation.z = -Math.PI * 0.42
    vesselGroup.add(rib)
  }

  // 关节机械臂（Articulated Robotic Manipulator Arms）
  const armJointMat = createMat('#d49a4c', { metalness: 0.82, roughness: 0.28 })
  const manipulatorArms: { shoulder: THREE.Group; forearm: THREE.Group; side: number }[] = []
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group()
    shoulder.position.set(side * 1.38, -0.52, 0.48)
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 12), titaniumOuter)
    mount.rotation.z = side * 0.5
    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.11), titaniumOuter)
    upperArm.position.set(side * 0.12, -0.24, 0.16)
    upperArm.rotation.set(0.55, 0, side * -0.25)
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), armJointMat)
    elbow.position.set(side * 0.18, -0.46, 0.32)

    const forearmGrp = new THREE.Group()
    forearmGrp.position.copy(elbow.position)
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.48, 10), titaniumOuter)
    forearm.rotation.x = Math.PI * 0.42
    forearm.position.set(0, -0.06, 0.22)
    const wrist = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), armJointMat)
    wrist.position.set(0, -0.11, 0.44)
    forearmGrp.add(forearm, wrist)
    for (const clawAngle of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.16, 4), armJointMat)
      claw.rotation.x = Math.PI * 0.48
      claw.position.set(Math.cos(clawAngle) * 0.045, -0.12 + Math.sin(clawAngle) * 0.045, 0.54)
      forearmGrp.add(claw)
    }
    shoulder.add(mount, upperArm, elbow, forearmGrp)
    vesselGroup.add(shoulder)
    manipulatorArms.push({ shoulder, forearm: forearmGrp, side })
  }

  // 前下方钨合金螺旋钻头锥（Front Tungsten Drill Cone）
  const drillTurret = new THREE.Group()
  drillTurret.position.set(0, -1.24, 0.92)
  drillTurret.rotation.x = 0.45
  const drillCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.22, 16), titaniumOuter)
  const drillPivot = new THREE.Group()
  drillPivot.position.y = -0.12
  const tungstenMat = createMat('#475263', { metalness: 0.9, roughness: 0.22 })
  const drillTipMat = createMat('#ffba66', { emissive: '#ff7b24', emissiveIntensity: 0.9, metalness: 0.8 })
  const drillCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 16), tungstenMat)
  drillCone.rotation.x = Math.PI
  drillCone.position.y = -0.36
  drillPivot.add(drillCone)
  for (let fl = 0; fl < 4; fl += 1) {
    const r = 0.25 - fl * 0.052
    const flute = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 18), brassHullMat)
    flute.rotation.x = Math.PI / 2 + 0.18
    flute.position.y = -0.14 - fl * 0.14
    drillPivot.add(flute)
  }
  const drillTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 12), drillTipMat)
  drillTip.rotation.x = Math.PI
  drillTip.position.y = -0.74
  drillPivot.add(drillTip)
  drillTurret.add(drillCollar, drillPivot)
  vesselGroup.add(drillTurret)

  const dorsalHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.24, 14), titaniumOuter)
  dorsalHatch.position.y = 1.5
  vesselGroup.add(dorsalHatch)

  // 舱内开放式观察甲板 + 发光控制台 + 真实比例（1.68m）地心领航员
  const cabinDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.26, 1.12, 0.1, 24),
    createMat('#344258', { metalness: 0.55, roughness: 0.45 }),
  )
  cabinDeck.position.set(0, -0.56, -0.05)
  vesselGroup.add(cabinDeck)

  const deckGlowRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.14, 0.022, 6, 32),
    createMat('#ffd890', { emissive: '#ff9d3b', emissiveIntensity: 1.2 }),
  )
  deckGlowRing.rotation.x = Math.PI / 2
  deckGlowRing.position.set(0, -0.5, -0.05)
  vesselGroup.add(deckGlowRing)

  const consoleBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.52, 0.28, 16),
    createMat('#2a364c', { metalness: 0.65, roughness: 0.34 }),
  )
  consoleBase.position.set(0, -0.38, 0.08)
  const consolePadMat = createMat('#8ef2de', { emissive: '#3cd8c4', emissiveIntensity: 1.15 })
  const consolePad = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.04, 16), consolePadMat)
  consolePad.position.set(0, -0.23, 0.08)
  vesselGroup.add(consoleBase, consolePad)

  const cabinLight = new THREE.PointLight('#ffd696', 2.4, 7.5, 1.6)
  cabinLight.position.set(0, 0.65, 0.25)
  vesselGroup.add(cabinLight)

  const pilot = createLinWeiSilhouette(disposableGeos, disposableMats)
  pilot.position.set(-0.68, -0.51, -0.18)
  pilot.rotation.y = 0.85
  vesselGroup.add(pilot)
  ctx.registerInteractive(pilot, {
    focusPoint: new THREE.Vector3(-0.68, 1.65, -0.33),
    onClick: () => ({
      label: '林微（落日六号）：不管下潜到多深，只要一朵全息野花还亮着，地面就没有远去。',
      sfx: 'star',
    }),
  })

  // 目标 1：钛金球舱外侧 4 枚琥珀中微子信标 + 顶部发射光束
  const beaconNodes: { mat: THREE.MeshStandardMaterial; halo: THREE.Sprite }[] = []
  const beaconCoords: [number, number, number][] = [
    [0, 1.72, 0],
    [-1.62, 0.08, 0],
    [1.62, 0.08, 0],
    [0, -1.62, 0],
  ]
  const beaconGroup = new THREE.Group()
  beaconCoords.forEach(([bx, by, bz]) => {
    const bMat = createMat('#ffcf78', { emissive: '#ff8a24', emissiveIntensity: 0.48, roughness: 0.2 })
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), bMat)
    crystal.position.set(bx, by, bz)
    const halo = makeGlowSprite(ctx.textures.glowHalo, '#ffa844', 1.05, 0.28)
    halo.position.set(bx, by, bz)
    beaconGroup.add(crystal, halo)
    beaconNodes.push({ mat: bMat, halo })
  })

  const dorsalBeamMat = new THREE.MeshBasicMaterial({
    color: '#ffbe66',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const dorsalBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 3.6, 14, 1, true), dorsalBeamMat)
  dorsalBeam.position.y = 3.45
  beaconGroup.add(dorsalBeam)
  vesselGroup.add(beaconGroup)

  const igniteBeacons = () => {
    beaconNodes.forEach((b) => {
      b.mat.emissiveIntensity = 2.1
      b.halo.material.opacity = 0.92
    })
    dorsalBeamMat.opacity = 0.36
    ctx.discoverEncounter('beacon')
    return { label: '点亮落日六号钛金球舱外四枚琥珀信标', sfx: 'lamp' as const }
  }
  ctx.registerInteractive(beaconGroup, {
    encounterId: 'beacon',
    focusPoint: new THREE.Vector3(0, 3.55, -0.15),
    onClick: igniteBeacons,
  })
  ctx.registerInteractive(outerHull, {
    encounterId: 'beacon',
    focusPoint: new THREE.Vector3(0, 2.3, -0.15),
    onClick: igniteBeacons,
  })

  // 目标 2：舱内 3D 全息金色草原野花投影
  const holoGroup = new THREE.Group()
  holoGroup.position.set(0, -0.2, 0.08)

  const holoBeamMat = new THREE.MeshBasicMaterial({
    color: '#ffd98a',
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const holoCone = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.88, 20, 1, true), holoBeamMat)
  holoCone.rotation.x = Math.PI
  holoCone.position.y = 0.44
  holoGroup.add(holoCone)

  const flowerPivot = new THREE.Group()
  flowerPivot.position.y = 0.12
  flowerPivot.scale.setScalar(0.58)

  const stemMat = createMat('#8ef5b4', {
    emissive: '#3fe090',
    emissiveIntensity: 1.15,
    transparent: true,
    opacity: 0.86,
  })
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05, 0.34, 0.02),
    new THREE.Vector3(0, 0.72, 0),
  ])
  flowerPivot.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.022, 6, false), stemMat))

  for (const side of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), stemMat)
    leaf.scale.set(1.65, 0.25, 0.55)
    leaf.position.set(side * 0.14, 0.32 + side * 0.05, 0)
    leaf.rotation.z = side * 0.45
    flowerPivot.add(leaf)
  }

  const petalHoloMat = createMat('#ffe49e', {
    emissive: '#ffba48',
    emissiveIntensity: 1.45,
    transparent: true,
    opacity: 0.9,
  })
  const blossomHead = new THREE.Group()
  blossomHead.position.y = 0.76
  for (let p = 0; p < 8; p += 1) {
    const a = (p / 8) * Math.PI * 2
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), petalHoloMat)
    petal.scale.set(0.65, 0.28, 1.55)
    petal.position.set(Math.cos(a) * 0.16, 0.02, Math.sin(a) * 0.16)
    petal.rotation.y = -a + Math.PI / 2
    petal.rotation.x = 0.35
    blossomHead.add(petal)
  }
  const corePollen = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 12, 10),
    createMat('#fff8dc', { emissive: '#ffd264', emissiveIntensity: 1.9 }),
  )
  blossomHead.add(corePollen)
  flowerPivot.add(blossomHead)

  // 环绕主野花的全息草原穹顶、起伏草坡、摇曳微风小树与发光野花群（Holographic Grassland Dome）
  const holoDomeMat = new THREE.MeshBasicMaterial({
    color: '#7ef2c8',
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    wireframe: true,
  })
  disposableMats.push(holoDomeMat)
  const holoDomeShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    holoDomeMat,
  )
  holoDomeShell.position.y = 0.04
  const holoDomeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.014, 6, 32),
    createMat('#96f8d4', { emissive: '#42e8a8', emissiveIntensity: 1.3 }),
  )
  holoDomeRing.rotation.x = Math.PI / 2
  holoDomeRing.position.y = 0.04

  // 起伏全息草坡（Rolling Meadow Hills）
  const meadowHillMat = createMat('#5ae098', {
    emissive: '#28a866',
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.78,
  })
  const hillSpecs: [number, number, number, number, number][] = [
    [0, 0.04, 0, 0.62, 0.14],
    [-0.24, 0.05, -0.14, 0.34, 0.18],
    [0.26, 0.05, 0.1, 0.3, 0.16],
  ]
  const miniMeadowRing = new THREE.Group()
  hillSpecs.forEach(([hx, hy, hz, r, h]) => {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      meadowHillMat,
    )
    hill.scale.set(1, h / r, 1)
    hill.position.set(hx, hy, hz)
    miniMeadowRing.add(hill)
  })

  // 草原草坡上的微风小树（Tiny Wind-Tree）
  const windTreePivot = new THREE.Group()
  windTreePivot.position.set(-0.28, 0.12, -0.14)
  const treeTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.024, 0.24, 6),
    createMat('#d4b488', { emissive: '#886030', emissiveIntensity: 0.6 }),
  )
  treeTrunk.position.y = 0.12
  treeTrunk.rotation.z = -0.1
  const treeCrownMat = createMat('#8ef5b4', {
    emissive: '#4ce692',
    emissiveIntensity: 1.1,
    transparent: true,
    opacity: 0.88,
  })
  const crownA = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), treeCrownMat)
  crownA.position.set(0.02, 0.28, 0)
  const crownB = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), treeCrownMat)
  crownB.position.set(-0.05, 0.24, 0.04)
  windTreePivot.add(treeTrunk, crownA, crownB)
  miniMeadowRing.add(windTreePivot)

  // 散落草坡的发光野花与草叶（Glowing Wildflowers）
  for (let m = 0; m < 10; m += 1) {
    const a = (m / 10) * Math.PI * 2
    const rad = 0.28 + (m % 3) * 0.11
    const fx = Math.cos(a) * rad
    const fz = Math.sin(a) * rad
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.18, 5), stemMat)
    blade.position.set(fx, 0.12, fz)
    const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), petalHoloMat)
    bud.position.set(fx, 0.22, fz)
    miniMeadowRing.add(blade, bud)
  }
  flowerPivot.add(holoDomeShell, holoDomeRing, miniMeadowRing)

  // 2. 发光全息草原野花微粒（Glowing Holographic Wildflower Meadow Particles）
  const M_PARTICLE_COUNT = 84
  const mParticlePos = new Float32Array(M_PARTICLE_COUNT * 3)
  const mParticleCol = new Float32Array(M_PARTICLE_COUNT * 3)
  const mParticlePhase = new Float32Array(M_PARTICLE_COUNT)
  const mParticleRad = new Float32Array(M_PARTICLE_COUNT)
  const mParticleBaseY = new Float32Array(M_PARTICLE_COUNT)
  const randMeadow = createSeededRand(2026)
  const meadowPalette = [new THREE.Color('#ffe69c'), new THREE.Color('#8ff5b8'), new THREE.Color('#ffd068')]
  for (let i = 0; i < M_PARTICLE_COUNT; i += 1) {
    const ang = randMeadow() * Math.PI * 2
    const rad = 0.16 + randMeadow() * 0.62
    const py = 0.08 + randMeadow() * 1.15
    mParticlePhase[i] = ang
    mParticleRad[i] = rad
    mParticleBaseY[i] = py
    mParticlePos[i * 3] = Math.cos(ang) * rad
    mParticlePos[i * 3 + 1] = py
    mParticlePos[i * 3 + 2] = Math.sin(ang) * rad
    const c = meadowPalette[i % meadowPalette.length]
    mParticleCol[i * 3] = c.r
    mParticleCol[i * 3 + 1] = c.g
    mParticleCol[i * 3 + 2] = c.b
  }
  const mParticleGeo = new THREE.BufferGeometry()
  mParticleGeo.setAttribute('position', new THREE.BufferAttribute(mParticlePos, 3))
  mParticleGeo.setAttribute('color', new THREE.BufferAttribute(mParticleCol, 3))
  const mParticleMat = new THREE.PointsMaterial({
    map: softDotTex,
    size: 0.095,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  })
  disposableGeos.push(mParticleGeo)
  disposableMats.push(mParticleMat)
  const meadowParticles = new THREE.Points(mParticleGeo, mParticleMat)
  holoGroup.add(meadowParticles)

  const flowerHalo = makeGlowSprite(ctx.textures.glowHalo, '#ffd98a', 1.45, 0.45)
  flowerHalo.position.y = 0.72
  flowerPivot.add(flowerHalo)

  holoGroup.add(flowerPivot)
  vesselGroup.add(holoGroup)

  let holoTargetScale = 0.58
  const expandHologram = () => {
    holoTargetScale = 1.15
    holoBeamMat.opacity = 0.3
    petalHoloMat.emissiveIntensity = 1.95
    flowerHalo.material.opacity = 0.88
    consolePadMat.emissiveIntensity = 1.9
    ctx.discoverEncounter('holo')
    return { label: '展开舱内全息金色草原野花投影 · 替她留住人间微风', sfx: 'star' as const }
  }
  ctx.registerInteractive(holoGroup, {
    encounterId: 'holo',
    focusPoint: new THREE.Vector3(0, 1.95, -0.05),
    onClick: expandHologram,
  })
  ctx.registerInteractive(consoleBase, {
    encounterId: 'holo',
    focusPoint: new THREE.Vector3(0, 1.72, -0.05),
    onClick: expandHologram,
  })

  // 目标 3：三道倾斜旋转金色中微子环 + 360 GPa 地核金色心跳冲击波
  const ringSpecs: [number, number, number, number, number][] = [
    [2.02, 0.042, 0.52, 0.22, 0.55],
    [2.44, 0.036, -0.44, 0.58, -0.42],
    [2.86, 0.03, 0.26, -0.62, 0.32],
  ]
  const neutrinoRings: { grp: THREE.Group; mat: THREE.MeshStandardMaterial; haloMat: THREE.MeshBasicMaterial; speed: number }[] = []
  const ringsRoot = new THREE.Group()

  ringSpecs.forEach(([rad, tube, rx, rz, spd], idx) => {
    const rg = new THREE.Group()
    rg.rotation.set(rx, idx * 0.9, rz)
    const rMat = createMat('#f4c882', {
      emissive: '#d87e20',
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2,
    })
    rg.add(new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 10, 48), rMat))
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#ffd480',
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    disposableMats.push(haloMat)
    rg.add(new THREE.Mesh(new THREE.TorusGeometry(rad, tube * 2.1, 8, 48), haloMat))
    const nodeMat = createMat('#fff0c8', { emissive: '#ffaa38', emissiveIntensity: 1.5 })
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2
      const nx = Math.cos(a) * rad
      const ny = Math.sin(a) * rad
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), nodeMat)
      node.position.set(nx, ny, 0)
      const nodeGlow = makeGlowSprite(ctx.textures.glowHalo, '#ffcf78', 0.56, 0.62)
      nodeGlow.position.set(nx, ny, 0)
      rg.add(node, nodeGlow)
    }
    ringsRoot.add(rg)
    neutrinoRings.push({ grp: rg, mat: rMat, haloMat, speed: spd })
  })
  vesselGroup.add(ringsRoot)
  g.add(vesselGroup)



  // 地核金色双搏心跳冲击波（球壳 + 赤道等离子波环）
  const shockWaves: { ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial; sphere: THREE.Mesh; sphereMat: THREE.MeshBasicMaterial; delay: number }[] = []
  for (let i = 0; i < 2; i += 1) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: i === 0 ? '#ffd884' : '#ff9c44',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.065, 10, 48), ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.set(0, 1.85, -0.15)
    ring.visible = false

    const sphereMat = new THREE.MeshBasicMaterial({
      color: '#ffca72',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
    })
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 18), sphereMat)
    sphere.position.set(0, 1.85, -0.15)
    sphere.visible = false

    g.add(ring, sphere)
    shockWaves.push({ ring, ringMat, sphere, sphereMat, delay: i * 0.42 })
  }

  let resonanceBoost = 0
  let shockTimer = -1
  let coreEnergyTarget = 0.38
  const fireCoreResonance = () => {
    resonanceBoost = 2.8
    shockTimer = 0
    coreEnergyTarget = 0.92
    neutrinoRings.forEach((r) => {
      r.mat.emissiveIntensity = 1.4
      r.haloMat.opacity = 0.62
    })
    ctx.triggerRipple(0, 0)
    shockWaves.forEach((w) => {
      w.ring.visible = true
      w.sphere.visible = true
    })
    ctx.discoverEncounter('resonance')
    return { label: '启动地核 360 GPa 金色心跳共振 · 中微子环全频对齐', sfx: 'celebrate' as const }
  }
  ctx.registerInteractive(ringsRoot, {
    encounterId: 'resonance',
    focusPoint: new THREE.Vector3(2.15, 2.05, -0.15),
    onClick: fireCoreResonance,
  })

  ctx.setFinaleTrigger(() => {
    resonanceBoost = 4.0
    shockTimer = 0
    coreEnergyTarget = 1.15
    holoTargetScale = 1.24
    ctx.triggerRipple(0, 0)
    ctx.setWaterBio(1.15)
    shockWaves.forEach((w) => {
      w.ring.visible = true
      w.sphere.visible = true
    })
  })

  ctx.addTick((t, dt) => {
    lavaUniforms.uTime.value = t
    lavaUniforms.uPulseAge.value = Math.min(10, lavaUniforms.uPulseAge.value + dt)
    lavaUniforms.uEnergy.value += (coreEnergyTarget - lavaUniforms.uEnergy.value) * Math.min(1, dt * 2.2)

    vesselGroup.position.y = 1.85 + Math.sin(t * 1.15) * 0.085
    resonanceBoost = Math.max(0, resonanceBoost - dt * 0.72)

    drillPivot.rotation.y += dt * (2.4 + resonanceBoost * 3.5)
    manipulatorArms.forEach((arm, idx) => {
      arm.shoulder.rotation.x = Math.sin(t * 0.9 + idx * 1.6) * 0.08
      arm.forearm.rotation.x = Math.sin(t * 1.3 + idx * 2.1) * 0.14
    })
    warningBeacons.forEach((wb) => {
      const pulse = 0.55 + 0.45 * Math.sin(t * 3.4 + wb.phase)
      wb.mat.emissiveIntensity = 0.7 + pulse * 1.35
      wb.halo.material.opacity = 0.25 + pulse * 0.55
    })
    fissureGlowMat.emissiveIntensity = 0.95 + Math.sin(t * 2.1) * 0.28 + resonanceBoost * 0.35
    windTreePivot.rotation.z = Math.sin(t * 2.2) * 0.12
    windTreePivot.rotation.x = Math.cos(t * 1.7) * 0.06

    neutrinoRings.forEach((r, idx) => {
      const mul = 1 + resonanceBoost * 1.25
      r.grp.rotation.z += dt * r.speed * mul
      r.grp.rotation.y += dt * (idx % 2 === 0 ? 0.24 : -0.2) * mul
    })

    const curS = flowerPivot.scale.x
    const nextS = curS + (holoTargetScale - curS) * Math.min(1, dt * 4.2)
    flowerPivot.scale.setScalar(nextS)
    flowerPivot.rotation.y = t * 0.65
    blossomHead.rotation.z = Math.sin(t * 1.8) * 0.08

    const meadowExpand = THREE.MathUtils.clamp((nextS - 0.58) / 0.6, 0, 1.2)
    mParticleMat.opacity = 0.52 + meadowExpand * 0.36
    const mpAttr = mParticleGeo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < M_PARTICLE_COUNT; i += 1) {
      const ang = mParticlePhase[i] + t * (0.42 + (i % 3) * 0.14)
      const rad = mParticleRad[i] * (0.72 + meadowExpand * 0.45)
      const py = ((mParticleBaseY[i] + t * 0.24) % 1.28) + 0.04
      mpAttr.setXYZ(i, Math.cos(ang) * rad, py, Math.sin(ang) * rad)
    }
    mpAttr.needsUpdate = true



    // 上升岩浆余烬
    const eAttr = emberGeo.attributes.position as THREE.BufferAttribute
    const updraft = 1 + resonanceBoost * 0.85
    for (let i = 0; i < emberCount; i += 1) {
      let y = eAttr.getY(i) + dt * emberSpd[i] * updraft
      if (y > 5.4) y = 0.02
      const x = eAttr.getX(i) + Math.sin(t * 1.4 + i) * dt * 0.22
      const z = eAttr.getZ(i) + Math.cos(t * 1.2 + i) * dt * 0.22
      eAttr.setXYZ(i, x, y, z)
    }
    eAttr.needsUpdate = true

    // 360 GPa 金色双搏心跳冲击波
    if (shockTimer >= 0) {
      shockTimer += dt
      const dur = 2.8
      if (shockTimer >= dur) {
        shockTimer = -1
        shockWaves.forEach((w) => {
          w.ring.visible = false
          w.sphere.visible = false
        })
      } else {
        shockWaves.forEach((w) => {
          const local = (shockTimer - w.delay) / 1.95
          if (local > 0 && local < 1) {
            w.ring.visible = true
            w.sphere.visible = true
            const ease = 1 - Math.pow(1 - local, 2.2)
            w.ring.scale.setScalar(1.0 + ease * 4.2)
            w.ringMat.opacity = (1 - local) * 0.92
            w.sphere.scale.setScalar(1.55 + ease * 3.5)
            w.sphereMat.opacity = Math.sin(local * Math.PI) * 0.26
          } else {
            w.ring.visible = false
            w.sphere.visible = false
          }
        })
      }
    }
  })

  ctx.addMoodHook((mood) => {
    cabinLight.intensity = mood === 'night' ? 2.9 : mood === 'dawn' ? 2.1 : 2.5
  })

  enableShadows(g, true, true)
  lavaMesh.castShadow = false
  embers.castShadow = false
  holoCone.castShadow = false
  dorsalBeam.castShadow = false
  meadowParticles.castShadow = false
}
