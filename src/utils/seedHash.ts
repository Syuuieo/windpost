/** FNV-1a 字符串散列：旧版 2D 种子、画布随机流与坐标回退都依赖它的确定性。 */
export function seedOf(text: string) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}
