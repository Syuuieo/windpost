export function normalizeAngleDiff(deg: number): number {
  let d = ((deg % 360) + 540) % 360 - 180
  if (d < -180) d += 360
  return d
}

/**
 * Computes relative bearing in degrees [-180, 180] from player pose to target (x, z),
 * where 0 means straight ahead along the player's forward vector (sin(yaw), cos(yaw)).
 */
export function computeRelativeBearing(
  playerX: number,
  playerZ: number,
  playerYaw: number,
  targetX: number,
  targetZ: number,
): { bearingDeg: number; distance: number } {
  const dx = targetX - playerX
  const dz = targetZ - playerZ
  const distance = Math.hypot(dx, dz)
  const targetAngle = Math.atan2(dx, dz)
  const diffRad = targetAngle - playerYaw
  const bearingDeg = normalizeAngleDiff((diffRad * 180) / Math.PI)
  return { bearingDeg, distance }
}
