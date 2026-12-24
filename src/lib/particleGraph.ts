export interface ParticlePoint {
  x: number
  y: number
}

export interface ParticleLink {
  i: number
  j: number
  /** 1 - distance / linkDist，越近越大 */
  strength: number
}

/**
 * 用空间哈希网格查找距离小于 linkDist 的粒子连线。
 * 相比逐对 O(n²) 检查，只比较相邻 3×3 格子中的粒子，平均 O(n)。
 * 返回的连线 i < j，strength 在 (0, 1] 之间。
 */
export function computeParticleLinks(points: ParticlePoint[], linkDist: number): ParticleLink[] {
  const links: ParticleLink[] = []
  if (linkDist <= 0 || points.length < 2) return links
  const cellSize = linkDist
  const grid = new Map<string, number[]>()
  for (let i = 0; i < points.length; i++) {
    const p = points[i]
    const key = Math.floor(p.x / cellSize) + ',' + Math.floor(p.y / cellSize)
    const bucket = grid.get(key)
    if (bucket) bucket.push(i)
    else grid.set(key, [i])
  }
  const maxD2 = linkDist * linkDist
  for (let i = 0; i < points.length; i++) {
    const p = points[i]
    const cx = Math.floor(p.x / cellSize)
    const cy = Math.floor(p.y / cellSize)
    for (let gx = cx - 1; gx <= cx + 1; gx++) {
      for (let gy = cy - 1; gy <= cy + 1; gy++) {
        const bucket = grid.get(gx + ',' + gy)
        if (!bucket) continue
        for (const j of bucket) {
          if (j <= i) continue
          const q = points[j]
          const dx = p.x - q.x
          const dy = p.y - q.y
          const d2 = dx * dx + dy * dy
          if (d2 < maxD2) {
            links.push({ i, j, strength: 1 - Math.sqrt(d2) / linkDist })
          }
        }
      }
    }
  }
  return links
}
