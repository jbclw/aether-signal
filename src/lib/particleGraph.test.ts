import { describe, expect, it } from 'vitest'
import { computeParticleLinks } from './particleGraph'

describe('particle graph', () => {
  it('matches brute-force links and ignores distant pairs', () => {
    let seed = 42
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    const points = Array.from({ length: 60 }, () => ({ x: rand() * 800, y: rand() * 600 }))
    const dist = 110
    const fast = computeParticleLinks(points, dist)
    const brute: { i: number; j: number }[] = []
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const dx = points[i].x - points[j].x
        const dy = points[i].y - points[j].y
        if (dx * dx + dy * dy < dist * dist) brute.push({ i, j })
      }
    }
    const fastPairs = fast
      .map((l) => l.i + '-' + l.j)
      .sort()
    const brutePairs = brute
      .map((l) => l.i + '-' + l.j)
      .sort()
    expect(fastPairs).toEqual(brutePairs)
    for (const link of fast) {
      expect(link.strength).toBeGreaterThan(0)
      expect(link.strength).toBeLessThanOrEqual(1)
      expect(link.i).toBeLessThan(link.j)
    }
    expect(computeParticleLinks([], dist)).toEqual([])
    expect(computeParticleLinks(points, 0)).toEqual([])
  })
})
