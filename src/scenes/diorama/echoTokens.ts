import type { DioramaSceneId } from '../../services/albumStorage'

export interface EchoTokenPayload {
  id: string
  message: string
  createdAt: number
}

export interface EchoTokenEvent extends EchoTokenPayload {
  source: 'click' | 'near'
}

export interface EchoAnchor {
  x: number
  z: number
}

const SCENE_ECHO_ANCHORS: Record<DioramaSceneId, EchoAnchor[]> = {
  agra: [
    { x: -4.2, z: 11.2 },
    { x: 2.8, z: 9.8 },
    { x: -1.4, z: 6.4 },
  ],
  rapanui: [
    { x: -6.4, z: 9.2 },
    { x: -1.6, z: 8.4 },
    { x: -4.0, z: 5.2 },
  ],
  griffith: [
    { x: -0.2, z: 5.25 },
    { x: -4.4, z: 5.1 },
    { x: 3.4, z: 5.5 },
  ],
  giza: [
    { x: 5.4, z: 12.2 },
    { x: 5.2, z: 8.35 },
    { x: -4.2, z: 9.2 },
  ],
  harbin: [
    { x: -3.6, z: 9.6 },
    { x: 3.4, z: 8.8 },
    { x: 0.2, z: 6.2 },
  ],
  georgia: [
    { x: -6.2, z: 9.4 },
    { x: -1.2, z: 8.6 },
    { x: -3.5, z: 5.4 },
  ],
  iceland: [
    { x: 2.2, z: 9.6 },
    { x: 7.0, z: 8.8 },
    { x: 4.5, z: 5.8 },
  ],
  kyoto: [
    { x: -11.6, z: 8.8 },
    { x: 5.2, z: 9.6 },
    { x: -2.0, z: 7.4 },
  ],
  core: [
    { x: -1.8, z: 6.6 },
    { x: 2.4, z: 6.2 },
    { x: 0.4, z: 4.2 },
  ],
  rome: [
    { x: -8.0, z: 10.2 },
    { x: -2.8, z: 9.6 },
    { x: -5.2, z: 6.6 },
  ],
  paris: [
    { x: -7.6, z: 9.2 },
    { x: -2.6, z: 8.4 },
    { x: -5.0, z: 5.6 },
  ],
  dali: [
    { x: 2.0, z: 9.2 },
    { x: 6.8, z: 8.6 },
    { x: 4.4, z: 5.8 },
  ],
}

export function echoAnchorsFor(sceneId: DioramaSceneId, start: [number, number, number]): EchoAnchor[] {
  const specific = SCENE_ECHO_ANCHORS[sceneId]
  if (specific) return specific
  const [x, , z] = start
  return [
    { x: x - 2.5, z: z - 1.6 },
    { x: x + 2.5, z: z - 2.2 },
    { x, z: z - 5.2 },
  ]
}

export function formatEchoTokenTime(timestamp: number): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '很久以前'
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${month}.${day} ${hour}:${minute}`
}
