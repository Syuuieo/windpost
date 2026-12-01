export function loadExportImage(src: string, errorMessage = 'IMAGE_LOAD_FAILED'): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous'
    }
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(errorMessage))
    img.src = src
  })
}

export function truncateCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let out = ''
  for (const ch of text) {
    if (ctx.measureText(`${out}${ch}…`).width > maxWidth) break
    out += ch
  }
  return `${out}…`
}

/** 按当前已设置的 ctx.font 测量宽度，支持显式 `\n` 换行并在超出 maxLines 时截断加省略号。 */
export function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const clean = text.trim()
  if (!clean || maxLines <= 0) return []
  const paragraphs = clean.split(/\r?\n/)
  const lines: string[] = []

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx += 1) {
    const para = paragraphs[pIdx]
    if (!para) {
      if (lines.length < maxLines) lines.push('')
      continue
    }
    let line = ''
    for (const ch of Array.from(para)) {
      const test = line + ch
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line)
        line = ch
        if (lines.length >= maxLines) {
          lines[maxLines - 1] = truncateCanvasText(ctx, `${lines[maxLines - 1]}…`, maxWidth)
          return lines
        }
      } else {
        line = test
      }
    }
    if (line) {
      if (lines.length >= maxLines) {
        lines[maxLines - 1] = truncateCanvasText(ctx, `${lines[maxLines - 1]}…`, maxWidth)
        return lines
      }
      lines.push(line)
    }
    if (pIdx < paragraphs.length - 1 && lines.length >= maxLines) {
      lines[maxLines - 1] = truncateCanvasText(ctx, `${lines[maxLines - 1]}…`, maxWidth)
      return lines
    }
  }
  return lines
}

export async function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  if (blob) {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
