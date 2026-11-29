import type * as THREE from 'three'
import { clamp } from '../framing'

export const WALK_RADIUS = 18
export const FLIGHT_RADIUS = 60
export const WALK_SPEED = 3.8
export const FLIGHT_SPEED = 7.6
export const FLIGHT_HEIGHT_MIN = 1.8
export const FLIGHT_HEIGHT_MAX = 60

export interface MoveAxes {
  x: number
  y: number
}

export interface MoveInput {
  fwd: number
  right: number
  up: number
}

export interface WalkViewState {
  walkPos: THREE.Vector3
  walkTargetPos: THREE.Vector3
  walkYaw: number
  walkTargetYaw: number
  walkPitch: number
  walkTargetPitch: number
  walkFov: number
  walkTargetFov: number
}

export function resolveMoveInput(moveAxis: MoveAxes, keysPressed: ReadonlySet<string>): MoveInput {
  let fwd = moveAxis.y
  let right = moveAxis.x
  let up = 0
  if (keysPressed.has('KeyW') || keysPressed.has('ArrowUp')) fwd += 1
  if (keysPressed.has('KeyS') || keysPressed.has('ArrowDown')) fwd -= 1
  if (keysPressed.has('KeyD') || keysPressed.has('ArrowRight')) right += 1
  if (keysPressed.has('KeyA') || keysPressed.has('ArrowLeft')) right -= 1
  if (keysPressed.has('Space') || keysPressed.has('KeyR')) up += 1
  if (keysPressed.has('KeyQ') || keysPressed.has('ControlLeft')) up -= 1
  return { fwd: clamp(fwd, -1, 1), right: clamp(right, -1, 1), up }
}

/** 飞行推进：沿视线方向前后、水平侧移与垂直升降，限制在空域圆柱内。 */
export function stepFlight(
  targetPos: THREE.Vector3,
  yaw: number,
  pitch: number,
  input: MoveInput,
  dt: number,
) {
  if (input.fwd === 0 && input.right === 0 && input.up === 0) return
  const cosPitch = Math.cos(pitch)
  const fwdX = Math.sin(yaw) * cosPitch
  const fwdY = Math.sin(pitch)
  const fwdZ = Math.cos(yaw) * cosPitch
  const rightX = -Math.cos(yaw)
  const rightZ = Math.sin(yaw)
  let vx = fwdX * input.fwd + rightX * input.right
  const vy = fwdY * input.fwd + input.up
  let vz = fwdZ * input.fwd + rightZ * input.right
  const mag = Math.hypot(vx, vy, vz)
  const scale = mag > 1 ? 1 / mag : 1
  vx *= scale
  const stepY = vy * scale
  vz *= scale
  const step = FLIGHT_SPEED * dt
  const nx = targetPos.x + vx * step
  const ny = clamp(targetPos.y + stepY * step, FLIGHT_HEIGHT_MIN, FLIGHT_HEIGHT_MAX)
  const nz = targetPos.z + vz * step
  const radial = Math.hypot(nx, nz)
  if (radial > FLIGHT_RADIUS) {
    const clampScale = FLIGHT_RADIUS / radial
    targetPos.set(nx * clampScale, ny, nz * clampScale)
  } else {
    targetPos.set(nx, ny, nz)
  }
}

/** 漫步推进：沿偏航方向移动，优先贴合地形高度采样器，否则限制在步行半径内。 */
export function stepWalk(
  targetPos: THREE.Vector3,
  yaw: number,
  input: MoveInput,
  dt: number,
  heightSampler: ((x: number, z: number) => number | null) | null,
  isNativeScene: boolean,
) {
  if (input.fwd === 0 && input.right === 0) return
  const norm = Math.hypot(input.fwd, input.right)
  const moveStep = (WALK_SPEED * dt) / norm
  const fwdX = Math.sin(yaw)
  const fwdZ = Math.cos(yaw)
  const rightX = -fwdZ
  const rightZ = fwdX
  const dx = (fwdX * input.fwd + rightX * input.right) * moveStep
  const dz = (fwdZ * input.fwd + rightZ * input.right) * moveStep
  let nx = targetPos.x + dx
  let nz = targetPos.z + dz

  if (heightSampler) {
    const hBoth = heightSampler(nx, nz)
    if (hBoth !== null) {
      targetPos.x = nx
      targetPos.z = nz
      targetPos.y = hBoth + 1.1
    } else {
      const hX = heightSampler(nx, targetPos.z)
      const hZ = heightSampler(targetPos.x, nz)
      if (hX !== null) {
        targetPos.x = nx
        targetPos.y = hX + 1.1
      } else if (hZ !== null) {
        targetPos.z = nz
        targetPos.y = hZ + 1.1
      }
    }
  } else {
    const radial = Math.hypot(nx, nz)
    const maxWalk = isNativeScene ? 26 : WALK_RADIUS
    if (radial > maxWalk) {
      const clampScale = maxWalk / radial
      nx *= clampScale
      nz *= clampScale
    }
    targetPos.x = nx
    targetPos.z = nz
  }
}

export function smoothWalkView(state: WalkViewState, dt: number) {
  const k = 1 - Math.exp(-dt * 8.2)
  state.walkPos.lerp(state.walkTargetPos, k)
  state.walkYaw += (state.walkTargetYaw - state.walkYaw) * k
  state.walkPitch += (state.walkTargetPitch - state.walkPitch) * k
  state.walkFov += (state.walkTargetFov - state.walkFov) * k
}

export function computeWalkLook(
  state: Pick<WalkViewState, 'walkPos' | 'walkYaw' | 'walkPitch'>,
  out: THREE.Vector3,
) {
  out.set(
    state.walkPos.x + Math.sin(state.walkYaw) * Math.cos(state.walkPitch) * 4,
    state.walkPos.y + Math.sin(state.walkPitch) * 4,
    state.walkPos.z + Math.cos(state.walkYaw) * Math.cos(state.walkPitch) * 4,
  )
}
