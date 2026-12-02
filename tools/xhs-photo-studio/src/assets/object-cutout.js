/* eslint comma-dangle: ["error", "always-multiline"] */
/**
 * Offline object cut-out (no model, no WASM). Frequency-tuned
 * saliency + a border colour model + a centre prior, then the
 * largest interior component. Returns the same {data, w, h} map
 * as the person segmenter. Best on a centred subject / studio
 * background; busy scenes fall back to the centre ellipse.
 */
;(function (MSZ) {
  'use strict'

  const WIDTH = 256
  const clamp = MSZ.util.clamp
  const smoothstep = MSZ.util.smoothstep

  /**
   * 1-D box blur, then swap axes — a cheap separable blur.
   * @param {Float32Array} src length w*h
   * @param {number} w width
   * @param {number} h height
   * @param {number} radius kernel radius in pixels
   * @param {Float32Array} out destination (may be src)
   */
  function boxBlur (src, w, h, radius, out) {
    const tmp = new Float32Array(w * h)
    const span = radius * 2 + 1
    for (let y = 0; y < h; y++) {
      let sum = 0
      const row = y * w
      for (let k = -radius; k <= radius; k++) {
        sum += src[row + clamp(k, 0, w - 1)]
      }
      for (let x = 0; x < w; x++) {
        tmp[x * h + y] = sum / span
        sum += src[row + clamp(x + 1 + radius, 0, w - 1)]
        sum -= src[row + clamp(x - radius, 0, w - 1)]
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0
      const col = x * h
      for (let k = -radius; k <= radius; k++) {
        sum += tmp[col + clamp(k, 0, h - 1)]
      }
      for (let y = 0; y < h; y++) {
        out[y * w + x] = sum / span
        sum += tmp[col + clamp(y + 1 + radius, 0, h - 1)]
        sum -= tmp[col + clamp(y - radius, 0, h - 1)]
      }
    }
  }

  /**
   * Otsu threshold on a float score map, mapped to 0..255 bins.
   * @param {Float32Array} values scores
   * @returns {number} threshold in the same units as values
   */
  function otsu (values) {
    let min = values[0]
    let max = values[0]
    for (let i = 1; i < values.length; i++) {
      if (values[i] < min) min = values[i]
      if (values[i] > max) max = values[i]
    }
    const span = max - min || 1
    const hist = new Float64Array(256)
    for (let i = 0; i < values.length; i++) {
      hist[Math.min(255, ((values[i] - min) / span * 255) | 0)]++
    }
    const total = values.length
    let sumAll = 0
    for (let t = 0; t < 256; t++) sumAll += t * hist[t]
    let sumB = 0
    let wB = 0
    let best = 0
    let bestT = 128
    for (let t = 0; t < 256; t++) {
      wB += hist[t]
      if (!wB) continue
      const wF = total - wB
      if (!wF) break
      sumB += t * hist[t]
      const mB = sumB / wB
      const mF = (sumAll - sumB) / wF
      const sep = wB * wF * (mB - mF) * (mB - mF)
      if (sep > best) {
        best = sep
        bestT = t
      }
    }
    return min + (bestT / 255) * span
  }

  /**
   * Binary dilate (max) or erode (min) with a square window.
   * @param {Uint8Array} src 0/1 mask
   * @param {number} w width
   * @param {number} h height
   * @param {number} radius window radius
   * @param {boolean} isDilate true = dilate, false = erode
   * @param {Uint8Array} out destination
   */
  function morph (src, w, h, radius, isDilate, out) {
    const tmp = new Uint8Array(w * h)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let acc = isDilate ? 0 : 1
        for (let k = -radius; k <= radius; k++) {
          const v = src[y * w + clamp(x + k, 0, w - 1)]
          acc = isDilate ? (acc | v) : (acc & v)
        }
        tmp[x * h + y] = acc
      }
    }
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) {
        let acc = isDilate ? 0 : 1
        for (let k = -radius; k <= radius; k++) {
          const v = tmp[x * h + clamp(y + k, 0, h - 1)]
          acc = isDilate ? (acc | v) : (acc & v)
        }
        out[y * w + x] = acc
      }
    }
  }

  /**
   * Collect connected components. Border-hugging slivers are skipped.
   * 8-connected, so thin diagonal bridges still join a single object.
   * @param {Uint8Array} binary 0/1 mask
   * @param {Float32Array} scores saliency scores
   * @param {number} w width
   * @param {number} h height
   * @returns {{pixels: number[], n: number, rank: number}[]}
   */
  function findComponents (binary, scores, w, h) {
    const seen = new Uint8Array(w * h)
    const qx = new Int16Array(w * h)
    const qy = new Int16Array(w * h)
    const comps = []
    const nbs = [-1, 0, 1, 0, 0, -1, 0, 1, -1, -1, 1, -1, -1, 1, 1, 1]
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const start = y * w + x
        if (!binary[start] || seen[start]) continue
        let head = 0
        let tail = 0
        qx[tail] = x
        qy[tail] = y
        tail++
        seen[start] = 1
        const pixels = []
        let n = 0
        let score = 0
        let border = 0
        let sx = 0
        let sy = 0
        while (head < tail) {
          const px = qx[head]
          const py = qy[head]
          head++
          const j = py * w + px
          pixels.push(j)
          n++
          score += scores[j]
          sx += px
          sy += py
          if (px === 0 || py === 0 || px === w - 1 || py === h - 1) {
            border++
          }
          for (let k = 0; k < 16; k += 2) {
            const nx = px + nbs[k]
            const ny = py + nbs[k + 1]
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
            const ni = ny * w + nx
            if (!binary[ni] || seen[ni]) continue
            seen[ni] = 1
            qx[tail] = nx
            qy[tail] = ny
            tail++
          }
        }
        if (border / n > 0.28 && n < w * h * 0.15) continue
        const cx = sx / n / w - 0.5
        const cy = sy / n / h - 0.5
        const centre = 1 - Math.min(1, Math.sqrt(cx * cx + cy * cy) * 2)
        const rank = score * (0.55 + 0.9 * centre)
        comps.push({ pixels, n, rank })
      }
    }
    comps.sort(function (a, b) { return b.rank - a.rank })
    return comps
  }

  /**
   * Build a soft object mask for `img`.
   * @param {HTMLImageElement} img source photo
   * @returns {{data: Float32Array, w: number, h: number}|null}
   */
  function compute (img) {
    if (!img) return null
    const w = WIDTH
    const h = Math.max(1, Math.round(WIDTH * MSZ.IMG.h / MSZ.IMG.w))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    MSZ.photo.drawCover(ctx, img, w, h)
    const px = ctx.getImageData(0, 0, w, h).data
    const n = w * h
    const rC = new Float32Array(n)
    const gC = new Float32Array(n)
    const bC = new Float32Array(n)
    let meanR = 0
    let meanG = 0
    let meanB = 0
    for (let i = 0; i < n; i++) {
      rC[i] = px[i * 4]
      gC[i] = px[i * 4 + 1]
      bC[i] = px[i * 4 + 2]
      meanR += rC[i]
      meanG += gC[i]
      meanB += bC[i]
    }
    meanR /= n
    meanG /= n
    meanB /= n
    boxBlur(rC, w, h, 3, rC)
    boxBlur(gC, w, h, 3, gC)
    boxBlur(bC, w, h, 3, bC)

    const band = Math.max(4, Math.round(Math.min(w, h) * 0.07))
    let bCount = 0
    let bR = 0
    let bG = 0
    let bB = 0
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (x >= band && y >= band && x < w - band && y < h - band) {
          continue
        }
        const i = y * w + x
        bR += px[i * 4]
        bG += px[i * 4 + 1]
        bB += px[i * 4 + 2]
        bCount++
      }
    }
    bR /= bCount || 1
    bG /= bCount || 1
    bB /= bCount || 1
    let bVar = 0
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (x >= band && y >= band && x < w - band && y < h - band) {
          continue
        }
        const i = y * w + x
        const dr = px[i * 4] - bR
        const dg = px[i * 4 + 1] - bG
        const db = px[i * 4 + 2] - bB
        bVar += dr * dr + dg * dg + db * db
      }
    }
    const bStd = Math.sqrt(bVar / (bCount || 1)) + 8

    const scores = new Float32Array(n)
    const sx = 0.4
    const sy = 0.44
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const sal = Math.sqrt(
          (rC[i] - meanR) * (rC[i] - meanR) +
          (gC[i] - meanG) * (gC[i] - meanG) +
          (bC[i] - meanB) * (bC[i] - meanB),
        )
        const dx = (x + 0.5) / w - 0.5
        const dy = (y + 0.5) / h - 0.52
        const prior = Math.exp(
          -0.5 * (dx * dx) / (sx * sx) - 0.5 * (dy * dy) / (sy * sy),
        )
        const dist = Math.sqrt(
          (px[i * 4] - bR) * (px[i * 4] - bR) +
          (px[i * 4 + 1] - bG) * (px[i * 4 + 1] - bG) +
          (px[i * 4 + 2] - bB) * (px[i * 4 + 2] - bB),
        )
        const bgLike = Math.exp(-0.5 * (dist / bStd) * (dist / bStd))
        scores[i] = sal * prior * (1 - bgLike)
      }
    }

    const thr = otsu(scores)
    const binary = new Uint8Array(n)
    for (let i = 0; i < n; i++) binary[i] = scores[i] >= thr ? 1 : 0
    const closed = new Uint8Array(n)
    const dilated = new Uint8Array(n)
    morph(binary, w, h, 3, true, dilated)
    morph(dilated, w, h, 3, false, closed)

    const comps = findComponents(closed, scores, w, h)
    if (!comps.length) return null
    const picked = [comps[0]]
    const minRank = comps[0].rank * 0.28
    for (let i = 1; i < comps.length; i++) {
      if (comps[i].rank >= minRank) picked.push(comps[i])
    }
    let area = 0
    for (let i = 0; i < picked.length; i++) area += picked[i].n
    const frac = area / n
    if (frac < 0.04 || frac > 0.9) return null

    const hard = new Float32Array(n)
    for (let c = 0; c < picked.length; c++) {
      const pix = picked[c].pixels
      for (let i = 0; i < pix.length; i++) hard[pix[i]] = 1
    }
    const soft = new Float32Array(n)
    boxBlur(hard, w, h, 3, soft)
    const data = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      data[i] = smoothstep(0.2, 0.8, soft[i])
    }
    return { data, w, h }
  }

  MSZ.objectCutout = { compute }
})(window.MSZ)
