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

const SCENE_ECHO_ANCHORS: Partial<Record<DioramaSceneId, EchoAnchor[]>> = {
  griffith: [
    { x: -0.2, z: 5.25 },
    { x: -4.4, z: 5.1 },
    { x: 3.4, z: 5.5 },
  ],
  giza: [
    { x: 5.4, z: 12.2 },
    { x: 5.2, z: 8.35 },
    { x: -14.2, z: 1.8 },
  ],
  kyoto: [
    { x: -11.6, z: 8.8 },
    { x: 5.2, z: 9.6 },
    { x: -2.0, z: 7.4 },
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
