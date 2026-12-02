/* eslint comma-dangle: ["error", "always-multiline"] */
/**
 * ASCII edge overlay for shadow areas of the poster photo.
 * Settings are fixed (not user-facing) and follow ASCII Lab
 * (mapping=edge, see ENGINEERING-NOTES for the source URL):
 * overlay on the already-drawn duotone, density 100%, contrast
 * 0.5x. Characters are 15% smaller than the photo grid cell,
 * near-white (20% source mix, full opacity, channel floor 220)
 * so they stay readable on the grid. One character per cell.
 * Brand glyphs (slash, hourglass, 深, boxed 圳) appear now and
 * then, drawn from the official SVGs. The cut-out subject is
 * left mostly clean.
 */
;(function (MSZ) {
  'use strict'

  const state = MSZ.state
  const IMG = MSZ.IMG
  const util = MSZ.util
  const clamp = util.clamp

  // Lab slider values (see ENGINEERING-NOTES for the mapping).
  // Grid / font follow the photo pixel-block, not the lab 6/13 px.
  const CONTRAST_MULT = 0.5
  // Kept close to white so glyphs do not wash into the grid.
  const COLOR_MIX = 0.2
  const CHAR_ALPHA = 1
  const MIN_CHANNEL = 220
  // Lab formula at 0.5x is 0.90 — too sparse after the shadow /
  // subject filters, so cap at 0.55 (still edges-only).
  const EDGE_THR = Math.min(0.55,
    Math.max(0.1, 1.06 - CONTRAST_MULT * 0.32))
  const SHADOW_TONE = 0.48
  const SUBJECT_MASK = 0.35
  const GLYPH_RATE = 0.1
  const CHARS = ' /\\*+·.-x'
  const SEED = 17
  const EDGE_W = 320
  const WHITE = [255, 255, 255]

  const glyphImgs = []
  const glyphTint = {}
  let lastMs = 0
  let lastCount = 0

  /**
   * Deterministic 0..1 hash (ASCII Lab posRandom).
   * @param {number} x cell x
   * @param {number} y cell y
   * @param {number} seed pattern seed
   * @returns {number}
   */
  function posRandom (x, y, seed) {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 113.3) *
      43758.5453123
    return n - Math.floor(n)
  }

  /** Load the four official Main glyphs (same files as the poster). */
  function loadGlyphs () {
    ;[0, 1, 2, 3].forEach(function (i) {
      util.loadImage('./assets/brand/glyph-' + i + '.svg')
        .then(function (img) { glyphImgs[i] = img }, function () {})
    })
  }

  /**
   * @param {number} index 0 slash, 1 hourglass, 2 深, 3 boxed 圳
   * @param {string} color css colour
   * @param {number} size pixel size
   * @returns {HTMLCanvasElement|null}
   */
  function getTintedGlyph (index, color, size) {
    const key = index + color + size
    if (glyphTint[key]) return glyphTint[key]
    if (!glyphImgs[index]) return null
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.drawImage(glyphImgs[index], 0, 0, size, size)
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = color
    ctx.fillRect(0, 0, size, size)
    glyphTint[key] = canvas
    return canvas
  }

  /**
   * Sobel edges of a downsampled view of the already-drawn
   * duotone photo (so pixel-block and subject outlines count).
   * @param {Uint8ClampedArray} rgba image data
   * @param {number} srcW width
   * @param {number} srcH height
   * @param {number} grid photo-space grid size (for blur radius)
   * @returns {{data: Uint8Array, w: number, h: number}}
   */
  function getEdges (rgba, srcW, srcH, grid) {
    const w = EDGE_W
    const h = Math.max(1, Math.round(EDGE_W * srcH / srcW))
    const gray = new Uint8Array(w * h)
    for (let y = 0; y < h; y++) {
      const sy = Math.min(srcH - 1, ((y + 0.5) * srcH / h) | 0)
      for (let x = 0; x < w; x++) {
        const sx = Math.min(srcW - 1, ((x + 0.5) * srcW / w) | 0)
        const p = (sy * srcW + sx) * 4
        gray[y * w + x] = (rgba[p] * 0.299 + rgba[p + 1] * 0.587 +
          rgba[p + 2] * 0.114) | 0
      }
    }
    const r = Math.max(1, Math.round(grid * 0.4 * w / srcW))
    const tmp = new Uint8Array(w * h)
    const blurred = new Uint8Array(w * h)
    const span = r * 2 + 1
    for (let y = 0; y < h; y++) {
      let sum = 0
      const row = y * w
      for (let k = -r; k <= r; k++) {
        sum += gray[row + clamp(k, 0, w - 1)]
      }
      for (let x = 0; x < w; x++) {
        tmp[x * h + y] = (sum / span) | 0
        sum += gray[row + clamp(x + 1 + r, 0, w - 1)]
        sum -= gray[row + clamp(x - r, 0, w - 1)]
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0
      const col = x * h
      for (let k = -r; k <= r; k++) {
        sum += tmp[col + clamp(k, 0, h - 1)]
      }
      for (let y = 0; y < h; y++) {
        blurred[y * w + x] = (sum / span) | 0
        sum += tmp[col + clamp(y + 1 + r, 0, h - 1)]
        sum -= tmp[col + clamp(y - r, 0, h - 1)]
      }
    }
    const edges = new Uint8Array(w * h)
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const gx =
          -blurred[(y - 1) * w + (x - 1)] +
          blurred[(y - 1) * w + (x + 1)] -
          2 * blurred[y * w + (x - 1)] +
          2 * blurred[y * w + (x + 1)] -
          blurred[(y + 1) * w + (x - 1)] +
          blurred[(y + 1) * w + (x + 1)]
        const gy =
          -blurred[(y - 1) * w + (x - 1)] -
          2 * blurred[(y - 1) * w + x] -
          blurred[(y - 1) * w + (x + 1)] +
          blurred[(y + 1) * w + (x - 1)] +
          2 * blurred[(y + 1) * w + x] +
          blurred[(y + 1) * w + (x + 1)]
        const mag = Math.sqrt(gx * gx + gy * gy)
        edges[y * w + x] = mag > 255 ? 255 : mag | 0
      }
    }
    return { data: edges, w, h }
  }

  /**
   * Max edge value in a photo-space cell, 0..1.
   * @param {{data: Uint8Array, w: number, h: number}} edges
   * @param {number} x0 left in photo pixels
   * @param {number} y0 top
   * @param {number} grid cell size
   * @param {number} srcW photo width
   * @param {number} srcH photo height
   * @returns {number}
   */
  function maxEdgeInCell (edges, x0, y0, grid, srcW, srcH) {
    const ex0 = Math.max(0, (x0 * edges.w / srcW) | 0)
    const ey0 = Math.max(0, (y0 * edges.h / srcH) | 0)
    const ex1 = Math.min(edges.w, Math.ceil((x0 + grid) * edges.w / srcW))
    const ey1 = Math.min(edges.h, Math.ceil((y0 + grid) * edges.h / srcH))
    let max = 0
    for (let y = ey0; y < ey1; y++) {
      const row = y * edges.w
      for (let x = ex0; x < ex1; x++) {
        const v = edges.data[row + x]
        if (v > max) max = v
      }
    }
    return max / 255
  }

  /**
   * Darkest background pixel in a cell (skip the cut-out subject).
   * Lets a cell that only has a dark silhouette on its edge still
   * receive a character when the centre sits on the subject or on
   * a light backdrop.
   * @returns {{x: number, y: number, p: number}|null}
   */
  function findStamp (rgba, mask, hasCutout, x0, y0, grid, w, h) {
    let best = null
    let bestLum = SHADOW_TONE
    const x1 = Math.min(w, x0 + grid)
    const y1 = Math.min(h, y0 + grid)
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const i = y * w + x
        if (hasCutout && mask[i] > SUBJECT_MASK) continue
        const p = i * 4
        const lum = (rgba[p] * 0.299 + rgba[p + 1] * 0.587 +
          rgba[p + 2] * 0.114) / 255
        if (lum > bestLum) continue
        bestLum = lum
        best = { x, y, p }
      }
    }
    return best
  }

  /**
   * Draw the ASCII overlay on top of the duotone photo.
   * Does not dim the photo (lab's 70% "原图透出" would wash out
   * the cut-out subject); characters are stamped at 88% opacity
   * only on dark edge cells in the background.
   * @param {CanvasRenderingContext2D} ctx identity transform
   * @param {number} scale canvas width / 1080
   * @param {object} entry photo cache
   * @param {ImageData} imageData the duotone pixels just drawn
   */
  function draw (ctx, scale, entry, imageData) {
    const t0 = typeof performance !== 'undefined' && performance.now
      ? performance.now()
      : Date.now()
    const w = entry.w
    const h = entry.h
    // Sit just under the visible photo pixel-grid cell.
    const grid = Math.max(4, Math.round(MSZ.PHOTO_BLOCK * scale))
    const font = Math.max(5, grid * 0.85)
    const rgba = imageData.data
    const edges = getEdges(rgba, w, h, grid)
    const hasCutout = state.isCutoutOn && !!entry.mask
    const ox = Math.round(IMG.x * scale)
    const oy = Math.round(IMG.y * scale)

    ctx.save()
    ctx.font = '700 ' + Math.round(font) + 'px "Chakra Petch", monospace'
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'
    ctx.globalAlpha = CHAR_ALPHA
    ctx.lineJoin = 'round'
    ctx.lineWidth = 1.25
    ctx.strokeStyle = '#000000'

    let count = 0
    for (let y = 0; y < h; y += grid) {
      for (let x = 0; x < w; x += grid) {
        const ev = maxEdgeInCell(edges, x, y, grid, w, h)
        if (ev < EDGE_THR) continue
        const stamp = findStamp(rgba, entry.mask, hasCutout, x, y, grid, w, h)
        if (!stamp) continue
        const p = stamp.p
        const normalized = Math.min(1, (ev - EDGE_THR) / (1 - EDGE_THR))
        let charIdx = (normalized * (CHARS.length - 1)) | 0
        if (charIdx < 1) charIdx = 1

        const fR = Math.max(MIN_CHANNEL,
          (WHITE[0] * (1 - COLOR_MIX) + rgba[p] * COLOR_MIX) | 0)
        const fG = Math.max(MIN_CHANNEL,
          (WHITE[1] * (1 - COLOR_MIX) + rgba[p + 1] * COLOR_MIX) | 0)
        const fB = Math.max(MIN_CHANNEL,
          (WHITE[2] * (1 - COLOR_MIX) + rgba[p + 2] * COLOR_MIX) | 0)
        const fill = 'rgb(' + fR + ',' + fG + ',' + fB + ')'

        const dx = ox + stamp.x
        const dy = oy + stamp.y
        const useGlyph = posRandom(stamp.x, stamp.y, SEED) < GLYPH_RATE
        if (useGlyph) {
          const gi = (posRandom(stamp.x + 1, stamp.y, SEED) * 4) | 0
          const size = Math.max(4, Math.round(font * 0.95))
          const tinted = getTintedGlyph(gi, fill, size)
          if (tinted) {
            ctx.drawImage(tinted, dx, dy, size, size)
            count++
            continue
          }
        }
        ctx.fillStyle = fill
        ctx.strokeText(CHARS.charAt(charIdx), dx, dy)
        ctx.fillText(CHARS.charAt(charIdx), dx, dy)
        count++
      }
    }
    ctx.restore()
    const t1 = typeof performance !== 'undefined' && performance.now
      ? performance.now()
      : Date.now()
    lastMs = t1 - t0
    lastCount = count
  }

  loadGlyphs()

  MSZ.ascii = {
    draw,
    lastMs: function () { return lastMs },
    lastCount: function () { return lastCount },
  }
})(window.MSZ)
