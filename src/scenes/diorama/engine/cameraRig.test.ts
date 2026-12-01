import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import {
  FLIGHT_HEIGHT_MAX,
  computeWalkLook,
  resolveMoveInput,
  smoothWalkView,
  stepFlight,
  stepWalk,
} from './cameraRig'

describe('cameraRig', () => {
  it('merges keyboard axes into clamped movement input', () => {
    const input = resolveMoveInput({ x: 0.5, y: -0.2 }, new Set(['KeyW', 'KeyD', 'Space', 'KeyQ']))
    expect(input).toEqual({ fwd: 0.8, right: 1, up: 0 })
  })

  it('walks along yaw and snaps to terrain height', () => {
    const pos = new THREE.Vector3(0, 2, 0)
    stepWalk(pos, Math.PI / 2, { fwd: 1, right: 0, up: 0 }, 0.5, () => 1.5, true)
    expect(pos.x).toBeCloseTo(1.9)
    expect(pos.z).toBeCloseTo(0)
    expect(pos.y).toBeCloseTo(2.6)
  })

  it('keeps walking inside the radius when no terrain sampler exists', () => {
    const pos = new THREE.Vector3(17, 1.7, 0)
    stepWalk(pos, Math.PI / 2, { fwd: 1, right: 0, up: 0 }, 1, null, false)
    expect(Math.hypot(pos.x, pos.z)).toBeCloseTo(18)
  })

  it('clamps flight altitude and radius', () => {
    const pos = new THREE.Vector3(0, 2, 0)
    stepFlight(pos, 0, 0, { fwd: 0, right: 0, up: 1 }, 100)
    expect(pos.y).toBe(FLIGHT_HEIGHT_MAX)

    const far = new THREE.Vector3(59, 10, 0)
    stepFlight(far, Math.PI / 2, 0, { fwd: 1, right: 0, up: 0 }, 10)
    expect(Math.hypot(far.x, far.z)).toBeCloseTo(60)
  })

  it('projects the walk look target four meters ahead of the eye', () => {
    const out = new THREE.Vector3()
    computeWalkLook({ walkPos: new THREE.Vector3(1, 2, 3), walkYaw: 0, walkPitch: 0 }, out)
    expect(out.x).toBeCloseTo(1)
    expect(out.y).toBeCloseTo(2)
    expect(out.z).toBeCloseTo(7)
  })

  it('interpolates walkYaw, walkPitch, and walkFov toward targets', () => {
    const state = {
      walkPos: new THREE.Vector3(0, 1.8, 0),
      walkTargetPos: new THREE.Vector3(2, 1.8, -4),
      walkYaw: 0,
      walkTargetYaw: 1.2,
      walkPitch: 0,
      walkTargetPitch: -0.3,
      walkFov: 56,
      walkTargetFov: 44,
    }
    smoothWalkView(state, 0.25)
    expect(state.walkYaw).toBeGreaterThan(0.9)
    expect(state.walkYaw).toBeLessThan(1.2)
    expect(state.walkPitch).toBeLessThan(-0.2)
    expect(state.walkPitch).toBeGreaterThan(-0.3)
    expect(state.walkFov).toBeLessThan(47)
    expect(state.walkFov).toBeGreaterThan(44)
  })

  it('resolves zero movement when no keys or axes are active and ignores opposing keys', () => {
    expect(resolveMoveInput({ x: 0, y: 0 }, new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD']))).toEqual({
      fwd: 0,
      right: 0,
      up: 0,
    })
  })

  it('clamps flight altitude at minimum height when descending', () => {
    const pos = new THREE.Vector3(0, 3, 0)
    stepFlight(pos, 0, 0, { fwd: 0, right: 0, up: -1 }, 10)
    expect(pos.y).toBe(1.8)
  })
})
