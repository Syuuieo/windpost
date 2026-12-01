import * as THREE from 'three'

export interface PainterlyTextures {
  brushStrokeTex: THREE.CanvasTexture
  starburstTex: THREE.CanvasTexture
  sandbarImpastoTex: THREE.CanvasTexture
  dispose: () => void
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement | undefined, CanvasRenderingContext2D | null] {
  if (typeof document === 'undefined') return [undefined, null]
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return [canvas, canvas.getContext('2d')]
}

/**
 * 程序化生成 3D 厚涂油画纹理集（笔触刷痕 / 放射状星芒 / 河岸厚涂沙洲）
 */
export function createPainterlyTextures(): PainterlyTextures {
  const [bCanvas, bCtx] = makeCanvas(256, 64)
  if (bCtx) {
    bCtx.clearRect(0, 0, 256, 64)
    let seed = 48271
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    const baseGrad = bCtx.createRadialGradient(128, 32, 12, 128, 32, 126)
    baseGrad.addColorStop(0, 'rgba(255,255,255,0.98)')
    baseGrad.addColorStop(0.62, 'rgba(248,250,255,0.86)')
    baseGrad.addColorStop(1, 'rgba(255,255,255,0)')
    bCtx.save()
    bCtx.translate(128, 32)
    bCtx.scale(1, 0.32)
    bCtx.fillStyle = baseGrad
    bCtx.beginPath()
    bCtx.arc(0, 0, 126, 0, Math.PI * 2)
    bCtx.fill()
    bCtx.restore()

    for (let i = 0; i < 34; i += 1) {
      const y = 8 + (i / 33) * 48 + (rand() - 0.5) * 3.2
      const xStart = 6 + rand() * 28
      const xEnd = 250 - rand() * 28
      const thickness = 1.3 + rand() * 2.8
      const alpha = 0.45 + rand() * 0.5
      const bright = 220 + Math.floor(rand() * 35)
      bCtx.strokeStyle = `rgba(${bright},${bright},${Math.min(255, bright + 6)},${alpha.toFixed(2)})`
      bCtx.lineWidth = thickness
      bCtx.lineCap = 'round'
      bCtx.beginPath()
      bCtx.moveTo(xStart, y)
      const midY = y + (rand() - 0.5) * 4.5
      bCtx.quadraticCurveTo(128, midY, xEnd, y + (rand() - 0.5) * 2.5)
      bCtx.stroke()
    }
  }
  const brushStrokeTex = new THREE.CanvasTexture(bCanvas)
  brushStrokeTex.colorSpace = THREE.SRGBColorSpace
  brushStrokeTex.needsUpdate = true

  const [sCanvas, sCtx] = makeCanvas(256, 256)
  if (sCtx) {
    sCtx.clearRect(0, 0, 256, 256)
    const cx = 128
    const cy = 128
    let seed = 19381
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    const outerGlow = sCtx.createRadialGradient(cx, cy, 2, cx, cy, 118)
    outerGlow.addColorStop(0, 'rgba(255, 254, 244, 0.98)')
    outerGlow.addColorStop(0.11, 'rgba(255, 246, 198, 0.72)')
    outerGlow.addColorStop(0.28, 'rgba(206, 242, 198, 0.24)')
    outerGlow.addColorStop(0.62, 'rgba(130, 206, 224, 0.08)')
    outerGlow.addColorStop(1, 'rgba(90, 165, 225, 0)')
    sCtx.fillStyle = outerGlow
    sCtx.fillRect(0, 0, 256, 256)

    for (let i = 0; i < 28; i += 1) {
      const ang = (i / 28) * Math.PI * 2 + (rand() - 0.5) * 0.1
      const len = 58 + rand() * 60
      const width = 1.6 + rand() * 2.8
      const grad = sCtx.createLinearGradient(
        cx,
        cy,
        cx + Math.cos(ang) * len,
        cy + Math.sin(ang) * len,
      )
      grad.addColorStop(0, 'rgba(255, 252, 228, 0.96)')
      grad.addColorStop(0.42, 'rgba(232, 248, 196, 0.65)')
      grad.addColorStop(1, 'rgba(165, 225, 222, 0)')
      sCtx.strokeStyle = grad
      sCtx.lineWidth = width
      sCtx.lineCap = 'round'
      sCtx.beginPath()
      sCtx.moveTo(cx + Math.cos(ang) * 6, cy + Math.sin(ang) * 6)
      sCtx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len)
      sCtx.stroke()
    }

    for (let p = 0; p < 48; p += 1) {
      const ang = (p / 48) * Math.PI * 2 + (rand() - 0.5) * 0.18
      const dist = 28 + (p % 3) * 18 + rand() * 14
      const px = cx + Math.cos(ang) * dist
      const py = cy + Math.sin(ang) * dist
      sCtx.save()
      sCtx.translate(px, py)
      sCtx.rotate(ang + Math.PI / 2)
      sCtx.fillStyle = p % 2 === 0 ? 'rgba(244, 250, 206, 0.62)' : 'rgba(176, 232, 228, 0.48)'
      sCtx.beginPath()
      sCtx.ellipse(0, 0, 4.2 + rand() * 3.5, 1.8 + rand() * 1.4, 0, 0, Math.PI * 2)
      sCtx.fill()
      sCtx.restore()
    }
  }
  const starburstTex = new THREE.CanvasTexture(sCanvas)
  starburstTex.colorSpace = THREE.SRGBColorSpace
  starburstTex.needsUpdate = true

  const [mCanvas, mCtx] = makeCanvas(512, 512)
  if (mCtx) {
    mCtx.fillStyle = '#9aa884'
    mCtx.fillRect(0, 0, 512, 512)
    const palette = [
      '#d8d3a8',
      '#c5c294',
      '#8fa488',
      '#6d857c',
      '#e2dcba',
      '#7f8e6e',
      '#465e78',
      '#b9aa78',
    ]
    let seed = 8191
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    for (let i = 0; i < 620; i += 1) {
      const x = rand() * 512
      const y = rand() * 512
      const w = 18 + rand() * 44
      const h = 5 + rand() * 11
      const ang = (rand() - 0.5) * 0.55
      mCtx.save()
      mCtx.translate(x, y)
      mCtx.rotate(ang)
      mCtx.fillStyle = palette[Math.floor(rand() * palette.length)]
      mCtx.globalAlpha = 0.45 + rand() * 0.45
      mCtx.beginPath()
      mCtx.ellipse(0, 0, w * 0.5, h * 0.5, 0, 0, Math.PI * 2)
      mCtx.fill()
      mCtx.restore()
    }
    mCtx.globalAlpha = 1
  }
  const sandbarImpastoTex = new THREE.CanvasTexture(mCanvas)
  sandbarImpastoTex.colorSpace = THREE.SRGBColorSpace
  sandbarImpastoTex.wrapS = THREE.RepeatWrapping
  sandbarImpastoTex.wrapT = THREE.RepeatWrapping
  sandbarImpastoTex.needsUpdate = true

  return {
    brushStrokeTex,
    starburstTex,
    sandbarImpastoTex,
    dispose: () => {
      brushStrokeTex.dispose()
      starburstTex.dispose()
      sandbarImpastoTex.dispose()
    },
  }
}

const dummy0 = new THREE.Object3D()

export interface FlowFieldSkyHandle {
  group: THREE.Group
  instancedMesh: THREE.InstancedMesh
  update: (elapsed: number, dt: number, swirlBoost: number) => void
  setNightFactor: (nightFactor: number) => void
}

export interface FlowFieldSkyOptions {
  count?: number
  swirlCenters?: [number, number, number][]
  palette?: (string | THREE.Color)[]
  highlightRatio?: number
  radius?: number
  frontBias?: number
  flowSpeed?: number
}

/**
 * 流场油画天穹 v2：天空每一笔都沿同一组漩涡流场差速公转，星夜时笔触发光、白昼时淡出。
 */
export function buildFlowFieldSky(
  parent: THREE.Object3D,
  brushTex: THREE.CanvasTexture,
  options: FlowFieldSkyOptions = {},
): FlowFieldSkyHandle {
  const group = new THREE.Group()
  group.name = 'flow-field-sky'

  const COUNT = options.count ?? 1600
  const RADIUS = options.radius ?? 100
  const FRONT_BIAS = options.frontBias ?? 0.68
  const FLOW_SPEED = options.flowSpeed ?? 0.05
  const swirlCenters = (options.swirlCenters ?? [
    [-16, 36, -92],
    [10, 42, -88],
    [30, 28, -84],
  ]).map((c) => new THREE.Vector3(...c))
  const palette = (options.palette ?? [
    '#061c4f',
    '#0b2d74',
    '#13429c',
    '#1f5bbf',
    '#3b7dd4',
    '#8cc2e6',
  ]).map((c) => new THREE.Color(c))
  const highlightRatio = options.highlightRatio ?? 0.09

  const geo = new THREE.PlaneGeometry(9.8, 2.3)
  const mat = new THREE.MeshBasicMaterial({
    map: brushTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  })
  const instancedMesh = new THREE.InstancedMesh(geo, mat, COUNT)
  instancedMesh.frustumCulled = false

  const centerPos: THREE.Vector3[] = []
  const tangentU: THREE.Vector3[] = []
  const radialV: THREE.Vector3[] = []
  const orbitRadius = new Float32Array(COUNT)
  const orbitAngle = new Float32Array(COUNT)
  const orbitSpeed = new Float32Array(COUNT)
  const baseScale = new Float32Array(COUNT * 2)
  const bobPhase = new Float32Array(COUNT)
  const bobAmp = new Float32Array(COUNT)

  let seed = 31337
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  const toCenter = new THREE.Vector3()
  const inPlane = new THREE.Vector3()
  const tangent = new THREE.Vector3()

  for (let i = 0; i < COUNT; i += 1) {
    const theta = i < COUNT * FRONT_BIAS ? (rand() - 0.5) * Math.PI * 1.3 : rand() * Math.PI * 2
    const elev = 0.02 + Math.pow(rand(), 0.76) * 0.84
    const radius = RADIUS * (0.92 + rand() * 0.18)
    const horiz = Math.cos(elev * Math.PI * 0.5) * radius
    const px = Math.sin(theta) * horiz
    const py = Math.sin(elev * Math.PI * 0.5) * radius + 2
    const pz = -Math.cos(theta) * horiz

    let nearest = swirlCenters[0]
    let minDist = Infinity
    for (const c of swirlCenters) {
      const d = (px - c.x) ** 2 + (py - c.y) ** 2 + (pz - c.z) ** 2
      if (d < minDist) {
        minDist = d
        nearest = c
      }
    }
    toCenter.set(px - nearest.x, py - nearest.y, pz - nearest.z)
    inPlane.set(px, py, pz).normalize()
    tangent.crossVectors(inPlane, toCenter)
    if (tangent.lengthSq() < 0.001) tangent.set(1, 0.18, 0)
    tangent.normalize()
    const radial = new THREE.Vector3().crossVectors(tangent, inPlane).normalize()

    centerPos.push(nearest)
    tangentU.push(tangent.clone())
    radialV.push(radial)
    orbitRadius[i] = Math.sqrt(minDist)
    orbitAngle[i] = rand() * Math.PI * 2
    orbitSpeed[i] = (0.42 + 1.25 / (1 + orbitRadius[i] * 0.022)) * (0.8 + rand() * 0.5)
    baseScale[i * 2] = 0.78 + rand() * 1.18
    baseScale[i * 2 + 1] = 0.72 + rand() * 0.92
    bobPhase[i] = rand() * Math.PI * 2
    bobAmp[i] = 0.35 + rand() * 0.75

    dummy0.position.set(px, py, pz)
    dummy0.lookAt(0, 8, 0)
    dummy0.rotateZ(Math.atan2(tangent.y, tangent.x) * 0.55 + (rand() - 0.5) * 0.32)
    dummy0.scale.set(baseScale[i * 2], baseScale[i * 2 + 1], 1)
    dummy0.updateMatrix()
    instancedMesh.setMatrixAt(i, dummy0.matrix)

    const isHighlight = rand() < highlightRatio
    const colIdx = isHighlight
      ? palette.length - 1
      : Math.min(palette.length - 2, Math.floor(rand() * (palette.length - 1)))
    instancedMesh.setColorAt(i, palette[colIdx])
  }
  instancedMesh.instanceMatrix.needsUpdate = true
  if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true

  group.add(instancedMesh)
  parent.add(group)

  const nightTint = new THREE.Color('#ffffff')
  const dayTint = new THREE.Color('#ffe0c0')
  const workColor = new THREE.Color()
  const tmpPos = new THREE.Vector3()
  let swirlAngle = 0
  let nightFactor = 0.95

  return {
    group,
    instancedMesh,
    update: (elapsed, dt, swirlBoost) => {
      swirlAngle += dt * FLOW_SPEED * (1 + swirlBoost * 5.5)
      for (let i = 0; i < COUNT; i += 1) {
        const a = orbitAngle[i] + swirlAngle * orbitSpeed[i]
        const r = orbitRadius[i]
        const c = centerPos[i]
        const u = tangentU[i]
        const v = radialV[i]
        const bob = Math.sin(elapsed * 0.4 + bobPhase[i]) * bobAmp[i]
        tmpPos.set(
          c.x + v.x * Math.cos(a) * r + u.x * Math.sin(a) * r,
          c.y + v.y * Math.cos(a) * r + u.y * Math.sin(a) * r + bob,
          c.z + v.z * Math.cos(a) * r + u.z * Math.sin(a) * r,
        )
        dummy0.position.copy(tmpPos)
        dummy0.lookAt(0, 8, 0)
        dummy0.rotateZ(Math.sin(elapsed * 0.3 + bobPhase[i]) * 0.16)
        dummy0.scale.set(baseScale[i * 2], baseScale[i * 2 + 1], 1)
        dummy0.updateMatrix()
        instancedMesh.setMatrixAt(i, dummy0.matrix)
      }
      instancedMesh.instanceMatrix.needsUpdate = true
    },
    setNightFactor: (nf) => {
      nightFactor = THREE.MathUtils.clamp(nf, 0, 1)
      workColor.copy(dayTint).lerp(nightTint, nightFactor)
      mat.color.copy(workColor)
      const dayFade = THREE.MathUtils.smoothstep(nightFactor, 0, 0.25)
      mat.opacity = THREE.MathUtils.lerp(0.07, 0.34, dayFade) + nightFactor * 0.58
    },
  }
}

/** 梵高「年轮」星晕纹理：同心环状厚涂笔刷光圈 */
export function buildStarHaloTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256)
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256)
    let seed = 4241
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    const cx = 128
    const cy = 128
    for (let ring = 0; ring < 4; ring += 1) {
      const r = 26 + ring * 24
      const segments = 22 + ring * 7
      for (let s = 0; s < segments; s += 1) {
        const ang = (s / segments) * Math.PI * 2 + rand() * 0.22
        const len = 7 + rand() * 9
        const w = 2.1 + rand() * 2.2
        const alpha = (0.34 - ring * 0.055) * (0.7 + rand() * 0.6)
        const x0 = cx + Math.cos(ang) * (r - len * 0.5)
        const y0 = cy + Math.sin(ang) * (r - len * 0.5)
        const x1 = cx + Math.cos(ang) * (r + len * 0.5)
        const y1 = cy + Math.sin(ang) * (r + len * 0.5)
        ctx.strokeStyle =
          ring % 2 === 0
            ? `rgba(255, 246, 208, ${alpha.toFixed(3)})`
            : `rgba(196, 236, 226, ${alpha.toFixed(3)})`
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
      }
    }
    const core = ctx.createRadialGradient(cx, cy, 1, cx, cy, 30)
    core.addColorStop(0, 'rgba(255, 254, 244, 0.9)')
    core.addColorStop(0.5, 'rgba(255, 246, 205, 0.4)')
    core.addColorStop(1, 'rgba(255, 246, 205, 0)')
    ctx.fillStyle = core
    ctx.fillRect(0, 0, 256, 256)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export interface StarHalosHandle {
  group: THREE.Group
  update: (elapsed: number, dt: number, nightFactor: number) => void
}

export interface StarHaloSpec {
  pos: [number, number, number]
  scale?: number
  rings?: number
  color?: string
}

/**
 * 「年轮」星晕：每颗亮星由 2-3 层缓慢反向旋转的同心环笔刷光圈 + 核心光点组成。
 */
export function buildStarHalos(
  parent: THREE.Object3D,
  haloTex: THREE.CanvasTexture,
  glowTex: THREE.Texture,
  specs: StarHaloSpec[],
): StarHalosHandle {
  const group = new THREE.Group()
  group.name = 'star-halos'
  interface HaloRing {
    mesh: THREE.Mesh
    mat: THREE.MeshBasicMaterial
    speed: number
    baseScale: number
    phase: number
  }
  const rings: HaloRing[] = []
  const cores: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial; base: number; phase: number }[] = []

  for (const spec of specs) {
    const scale = spec.scale ?? 7
    const ringCount = spec.rings ?? 2
    for (let r = 0; r < ringCount; r += 1) {
      const s = scale * (0.62 + r * 0.42)
      const mat = new THREE.MeshBasicMaterial({
        map: haloTex,
        color: spec.color ?? '#f4ecd0',
        transparent: true,
        opacity: 0.5 - r * 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      })
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat)
      mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2])
      mesh.scale.set(s, s, 1)
      mesh.rotation.z = r * 1.3 + spec.pos[0] * 0.13
      group.add(mesh)
      rings.push({
        mesh,
        mat,
        speed: (r % 2 === 0 ? 1 : -1) * (0.16 + r * 0.07),
        baseScale: s,
        phase: spec.pos[0] * 0.21 + r * 2.1,
      })
    }
    const coreMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: '#fffbe8',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
    const core = new THREE.Sprite(coreMat)
    core.position.set(spec.pos[0], spec.pos[1], spec.pos[2])
    core.scale.set(scale * 0.3, scale * 0.3, 1)
    group.add(core)
    cores.push({ sprite: core, mat: coreMat, base: scale * 0.3, phase: spec.pos[1] * 0.17 })
  }

  parent.add(group)

  return {
    group,
    update: (elapsed, _dt, nightFactor) => {
      const vis = THREE.MathUtils.clamp((nightFactor - 0.1) / 0.6, 0, 1)
      group.visible = vis > 0.02
      if (!group.visible) return
      for (const r of rings) {
        r.mesh.rotation.z += r.speed * 0.016
        const pulse = 1 + Math.sin(elapsed * 0.8 + r.phase) * 0.045
        r.mesh.scale.set(r.baseScale * pulse, r.baseScale * pulse, 1)
        r.mat.opacity = (0.5 - (r.baseScale / 40) * 0.4) * 0.5 * vis + 0.12 * vis
      }
      for (const c of cores) {
        const tw = 0.9 + Math.sin(elapsed * 2.1 + c.phase) * 0.1
        c.sprite.scale.set(c.base * tw, c.base * tw, 1)
        c.mat.opacity = 0.92 * vis
      }
    },
  }
}
