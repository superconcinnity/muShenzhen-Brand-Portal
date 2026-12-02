/* eslint comma-dangle: ["error", "always-multiline"] */
/**
 * Photo layer: cover-crop, luminance cache, person mask (AI or centre
 * ellipse) and the duotone / pixel-block background treatment.
 */
;(function (MSZ) {
  'use strict'

  const state = MSZ.state
  const IMG = MSZ.IMG
  const PALETTES = MSZ.PALETTES
  const util = MSZ.util
  const clamp = util.clamp
  const smoothstep = util.smoothstep

  let cache = null // { key, img, w, h, lum, mask, maskRef }

  /**
   * Draw `img` cover-cropped into w x h (slightly biased to keep heads).
   * @param {CanvasRenderingContext2D} ctx target
   * @param {HTMLImageElement} img source photo
   * @param {number} w target width
   * @param {number} h target height
   */
  function drawCover (ctx, img, w, h) {
    const iw = img.naturalWidth || img.width
    const ih = img.naturalHeight || img.height
    const ratio = Math.max(w / iw, h / ih)
    const sw = w / ratio
    const sh = h / ratio
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) * 0.35, sw, sh, 0, 0, w, h)
  }

  /**
   * Bilinear sample of a probability map, tightened to a soft edge.
   * @param {{data: Float32Array, w: number, h: number}} src AI mask
   * @param {number} u 0..1 horizontal position
   * @param {number} v 0..1 vertical position
   * @returns {number} 0..1 opacity
   */
  function sampleMask (src, u, v) {
    const fx = u * src.w - 0.5
    const fy = v * src.h - 0.5
    const x0 = clamp(Math.floor(fx), 0, src.w - 1)
    const y0 = clamp(Math.floor(fy), 0, src.h - 1)
    const x1 = clamp(x0 + 1, 0, src.w - 1)
    const y1 = clamp(y0 + 1, 0, src.h - 1)
    const tx = clamp(fx - x0, 0, 1)
    const ty = clamp(fy - y0, 0, 1)
    const d = src.data
    const a = d[y0 * src.w + x0]
    const top = a + (d[y0 * src.w + x1] - a) * tx
    const bottom = d[y1 * src.w + x0] +
      (d[y1 * src.w + x1] - d[y1 * src.w + x0]) * tx
    return smoothstep(0.3, 0.7, top + (bottom - top) * ty)
  }

  /**
   * (Re)build the full-size mask for a cache entry.
   * @param {object} entry cache entry
   */
  function buildMask (entry) {
    const w = entry.w
    const h = entry.h
    const mask = new Float32Array(w * h)
    let i = 0
    entry.maskRef = state.mask
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        if (state.mask) {
          mask[i] = sampleMask(state.mask, (x + 0.5) / w, (y + 0.5) / h)
        } else {
          // Fallback: soft centred ellipse
          const dx = (x / w - 0.5) / 0.34
          const dy = (y / h - 0.58) / 0.47
          const dist = Math.sqrt(dx * dx + dy * dy)
          mask[i] = smoothstep(0, 1, (1.08 - dist) / 0.16)
        }
      }
    }
    entry.mask = mask
  }

  /**
   * @param {number} scale render scale (1 = 1080 wide design space)
   * @returns {object} cached luminance + mask for this scale
   */
  function getCache (scale) {
    const key = scale.toFixed(4)
    if (cache && cache.key === key && cache.img === state.img) {
      if (cache.maskRef !== state.mask) buildMask(cache)
      return cache
    }
    const w = Math.max(1, Math.round(IMG.w * scale))
    const h = Math.max(1, Math.round(IMG.h * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    drawCover(ctx, state.img, w, h)
    const px = ctx.getImageData(0, 0, w, h).data
    const lum = new Float32Array(w * h)
    for (let i = 0; i < lum.length; i++) {
      lum[i] = (px[i * 4] * 0.2126 + px[i * 4 + 1] * 0.7152 +
        px[i * 4 + 2] * 0.0722) / 255
    }
    cache = { key, img: state.img, w, h, lum, rgb: px }
    buildMask(cache)
    return cache
  }

  /**
   * Mean luminance per background block (for the pixel-block backdrop).
   * @returns {{values: Float32Array, cols: number}}
   */
  function blockAverages (entry, size) {
    const cols = Math.ceil(entry.w / size)
    const rows = Math.ceil(entry.h / size)
    const sums = new Float32Array(cols * rows)
    const counts = new Float32Array(cols * rows)
    for (let y = 0; y < entry.h; y++) {
      for (let x = 0; x < entry.w; x++) {
        const k = Math.floor(y / size) * cols + Math.floor(x / size)
        sums[k] += entry.lum[y * entry.w + x]
        counts[k]++
      }
    }
    for (let j = 0; j < sums.length; j++) sums[j] /= counts[j] || 1
    return { values: sums, cols }
  }

  /**
   * Mix two RGB triples.
   * @returns {number[]}
   */
  function mix (a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ]
  }

  /**
   * Mean RGB per background block (original-colour cut-out backdrop).
   * @returns {{values: Float32Array, cols: number}}
   */
  function blockRgbAverages (entry, size) {
    const cols = Math.ceil(entry.w / size)
    const rows = Math.ceil(entry.h / size)
    const sums = new Float32Array(cols * rows * 3)
    const counts = new Float32Array(cols * rows)
    const rgb = entry.rgb
    for (let y = 0; y < entry.h; y++) {
      for (let x = 0; x < entry.w; x++) {
        const k = Math.floor(y / size) * cols + Math.floor(x / size)
        const p = (y * entry.w + x) * 4
        sums[k * 3] += rgb[p]
        sums[k * 3 + 1] += rgb[p + 1]
        sums[k * 3 + 2] += rgb[p + 2]
        counts[k]++
      }
    }
    for (let j = 0; j < counts.length; j++) {
      const n = counts[j] || 1
      sums[j * 3] /= n
      sums[j * 3 + 1] /= n
      sums[j * 3 + 2] /= n
    }
    return { values: sums, cols }
  }

  /**
   * Brightness / contrast on one 0..255 channel. No duotone mapping.
   * @returns {number}
   */
  function adjustChannel (value, contrast, shift) {
    return clamp(((value / 255 - 0.5) * contrast + 0.5 + shift) * 255,
      0, 255)
  }

  /**
   * Draw the cover-cropped photo in its original colours, still with
   * the cut-out pixel-block backdrop (from source colour), then ASCII.
   * @param {CanvasRenderingContext2D} ctx target at identity transform
   * @param {number} scale render scale
   * @param {object} entry photo cache
   */
  function renderOriginalPhoto (ctx, scale, entry) {
    const w = entry.w
    const h = entry.h
    const out = ctx.createImageData(w, h)
    const data = out.data
    const src = entry.rgb
    const contrast = state.contrast
    const shift = state.brightness
    const hasCutout = state.isCutoutOn && !!entry.mask
    const block = Math.max(4, Math.round(MSZ.PHOTO_BLOCK * scale))
    const blocks = hasCutout ? blockRgbAverages(entry, block) : null
    let i = 0
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        const p = i * 4
        let r = adjustChannel(src[p], contrast, shift)
        let g = adjustChannel(src[p + 1], contrast, shift)
        let b = adjustChannel(src[p + 2], contrast, shift)
        const m = hasCutout ? entry.mask[i] : 1
        if (m < 0.999) {
          const bi = Math.floor(y / block) * blocks.cols +
            Math.floor(x / block)
          const dim = (x % block === 0 || y % block === 0) ? 0.8 : 1
          const br = adjustChannel(blocks.values[bi * 3], contrast, shift)
          const bg = adjustChannel(blocks.values[bi * 3 + 1], contrast, shift)
          const bb = adjustChannel(blocks.values[bi * 3 + 2], contrast, shift)
          const mixed = mix(
            [br * dim, bg * dim, bb * dim],
            [r, g, b],
            m)
          r = mixed[0]
          g = mixed[1]
          b = mixed[2]
        }
        data[p] = r
        data[p + 1] = g
        data[p + 2] = b
        data[p + 3] = 255
      }
    }
    ctx.putImageData(out, Math.round(IMG.x * scale), Math.round(IMG.y * scale))
    if (MSZ.ascii) MSZ.ascii.draw(ctx, scale, entry, out)
  }

  /**
   * Draw the duotone photo (with optional cut-out) into the poster.
   * @param {CanvasRenderingContext2D} ctx target at identity transform
   * @param {number} scale render scale
   */
  function renderPhoto (ctx, scale) {
    const entry = getCache(scale)
    const pal = PALETTES[state.palette]
    if (pal && pal.original) {
      renderOriginalPhoto(ctx, scale, entry)
      return
    }
    const w = entry.w
    const h = entry.h
    const out = ctx.createImageData(w, h)
    const data = out.data
    const dark = util.hexToRgb(pal.dark)
    const light = util.hexToRgb(pal.light)
    const bgDark = util.hexToRgb(pal.bg[0])
    const bgLight = util.hexToRgb(pal.bg[1])
    const contrast = state.contrast
    const shift = state.brightness
    const softness = Math.max(0.02, state.softness)
    const edge0 = state.threshold - softness
    const edge1 = state.threshold + softness
    const hasCutout = state.isCutoutOn && !!entry.mask
    const block = Math.max(4, Math.round(MSZ.PHOTO_BLOCK * scale))
    const blocks = hasCutout ? blockAverages(entry, block) : null
    let i = 0

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        const tone = (entry.lum[i] - 0.5) * contrast + 0.5 + shift
        let rgb = mix(dark, light, smoothstep(edge0, edge1, tone))
        const m = hasCutout ? entry.mask[i] : 1
        if (m < 0.999) {
          const bi = Math.floor(y / block) * blocks.cols + Math.floor(x / block)
          const bTone = (blocks.values[bi] - 0.5) * contrast + 0.5 + shift
          const bg = mix(bgDark, bgLight,
            smoothstep(edge0 - 0.1, edge1 + 0.1, bTone) * 0.85)
          const dim = (x % block === 0 || y % block === 0) ? 0.8 : 1
          rgb = mix([bg[0] * dim, bg[1] * dim, bg[2] * dim], rgb, m)
        }
        data[i * 4] = rgb[0]
        data[i * 4 + 1] = rgb[1]
        data[i * 4 + 2] = rgb[2]
        data[i * 4 + 3] = 255
      }
    }
    ctx.putImageData(out, Math.round(IMG.x * scale), Math.round(IMG.y * scale))
    if (MSZ.ascii) MSZ.ascii.draw(ctx, scale, entry, out)
  }

  MSZ.photo = {
    renderPhoto,
    drawCover,
    clearCache: function () { cache = null },
  }
})(window.MSZ)
