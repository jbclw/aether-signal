import {
  Hct,
  QuantizerCelebi,
  Score,
  argbFromRgb,
  hexFromArgb,
} from '@material/material-color-utilities'

/**
 * 从 RGBA 像素中按 Monet（Material Color Utilities）思路提取强调色：
 * QuantizerCelebi 量化 -> Score 选出适合作为主题的源色 -> HCT 映射到深色背景高对比强调色
 * 返回 #RRGGBB；灰阶/无彩色或空图像返回 null（由调用方回退到预设色）
 */
export function extractCoverAccentFromRgba(data: Uint8ClampedArray | number[]): string | null {
  if (!data || data.length < 4) return null
  const pixels: number[] = []
  let rSum = 0
  let gSum = 0
  let bSum = 0
  let count = 0
  for (let i = 0; i + 3 < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const a = data[i + 3]
    if (a < 64) continue
    pixels.push((255 << 24) | (r << 16) | (g << 8) | b)
    rSum += r
    gSum += g
    bSum += b
    count++
  }
  if (count === 0 || pixels.length === 0) return null

  // 控制像素数量（例如 128x128 封面），避免量化器处理过多样本
  const maxSamples = 4096
  const step = Math.max(1, Math.ceil(pixels.length / maxSamples))
  const sample = step > 1 ? pixels.filter((_, idx) => idx % step === 0) : pixels

  const fallback = argbFromRgb(
    Math.round(rSum / count),
    Math.round(gSum / count),
    Math.round(bSum / count),
  )
  const quantized = QuantizerCelebi.quantize(sample, 128)
  const ranked = Score.score(quantized, {
    desired: 4,
    filter: true,
    fallbackColorARGB: fallback,
  })
  const source = ranked[0] ?? fallback
  const sourceHct = Hct.fromInt(source)
  if (!Number.isFinite(sourceHct.hue) || sourceHct.chroma < 8) return null

  // 深色 UI：保持封面色相，提高低饱和封面的色度，映射到明亮的 Tone 82
  const chroma = Math.max(48, Math.min(120, sourceHct.chroma * 1.15))
  const accentArgb = Hct.from(sourceHct.hue, chroma, 82).toInt()
  return hexFromArgb(accentArgb).toUpperCase()
}

/** 从封面 object URL 读取并提取强调色；失败时 reject 或返回 null */
export async function extractCoverAccent(url: string): Promise<string | null> {
  const img = new Image()
  img.decoding = 'async'
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('cover-load-failed'))
    img.src = url
  })
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(img, 0, 0, size, size)
  const imageData = ctx.getImageData(0, 0, size, size)
  return extractCoverAccentFromRgba(imageData.data)
}
