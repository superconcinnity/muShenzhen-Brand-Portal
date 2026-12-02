/* eslint comma-dangle: ["error", "always-multiline"] */
/**
 * Poster layer: black field, per-mode frame, sparse margin squares,
 * official glyphs, corner catalogue name, text, line-art skyline
 * in the black band below the frame. Exposes MSZ.renderer.
 */
;(function (MSZ) {
  'use strict'

  const state = MSZ.state
  const IMG = MSZ.IMG
  const C = MSZ.C
  const MODES = MSZ.MODES
  const KEEP = MSZ.KEEP
  const hash = MSZ.util.hash

  const FONT_FAMILY = '"Chakra Petch", "PingFang SC", "Hiragino Sans GB", ' +
    '"Microsoft YaHei", sans-serif'
  const GRID_UNIT = 36
  const GRID_COLS = 30
  const GRID_ROWS = 40
  const CLUSTER_CELL = 44
  // Sit along the bottom of the frame, then the title below (v1.1).
  const SKYLINE_Y = 1172
  const SKYLINE_H = 52
  const SKYLINE_COLOR = '#3b3b3b'

  const glyphImgs = []
  let logoImg = null
  const glyphTint = {}

  /**
   * Load the logo, 4 brand glyph tiles and the fonts (all package files).
   * Individual failures are tolerated: the poster still renders.
   * @returns {Promise<void>}
   */
  function loadBrand () {
    const load = MSZ.util.loadImage
    const jobs = [load('./assets/brand/mushenzhen-full-green.svg')
      .then(function (img) { logoImg = img })]
    ;[0, 1, 2, 3].forEach(function (i) {
      jobs.push(load('./assets/brand/glyph-' + i + '.svg')
        .then(function (img) { glyphImgs[i] = img }))
    })
    if (document.fonts && typeof document.fonts.load === 'function') {
      jobs.push(Promise.all([
        document.fonts.load('700 118px "Chakra Petch"'),
        document.fonts.load('700 72px "Chakra Petch"'),
        document.fonts.load('400 26px "Chakra Petch"'),
      ]))
    }
    return Promise.all(jobs.map(function (job) {
      return job.catch(function () {})
    })).then(function () {})
  }

  /**
   * @param {number} index glyph 0 slash, 1 hourglass, 2 深, 3 圳
   * @param {string} color tint colour
   * @param {number} size pixel size
   * @returns {HTMLCanvasElement|null} cached tinted glyph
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

  /** Draw one glyph tile (optional fill) in design-space units. */
  function drawGlyphTile (ctx, scale, x, y, size, glyph, fill, glyphColor) {
    if (fill) {
      ctx.fillStyle = fill
      ctx.fillRect(x, y, size, size)
    }
    const tinted = getTintedGlyph(glyph, glyphColor,
      Math.max(8, Math.round(size * 0.8 * scale)))
    if (!tinted) return
    ctx.drawImage(tinted, x + size * 0.1, y + size * 0.1,
      size * 0.8, size * 0.8)
  }

  function hitsKeepZone (x, y, size) {
    return KEEP.some(function (zone) {
      return x < zone[0] + zone[2] && x + size > zone[0] &&
        y < zone[1] + zone[3] && y + size > zone[1]
    })
  }

  function overlapsPhoto (x, y, size, pad) {
    return x < IMG.x + IMG.w + pad && x + size > IMG.x - pad &&
      y < IMG.y + IMG.h + pad && y + size > IMG.y - pad
  }

  /** Mode frame around the photo. */
  function renderFrame (ctx) {
    const frame = MODES[state.mode].frame
    if (!frame.w) return
    const x = IMG.x - frame.w
    const y = IMG.y - frame.w
    const w = IMG.w + frame.w * 2
    const h = IMG.h + frame.w * 2
    ctx.fillStyle = frame.color
    ctx.fillRect(x, y, w, frame.w)
    ctx.fillRect(x, y + h - frame.w, w, frame.w)
    ctx.fillRect(x, y, frame.w, h)
    ctx.fillRect(x + w - frame.w, y, frame.w, h)
  }

  /** Slash / glyph strip above the photo (Moments, poster 04). */
  function renderStrip (ctx, scale) {
    const mode = MODES[state.mode]
    if (!mode.strip) return
    const count = 18
    const step = IMG.w / count
    for (let i = 0; i < count; i++) {
      const h = hash(i, 3, mode.seed)
      let glyph = 0
      let color = h < 0.5 ? mode.strip[0] : mode.strip[1]
      if (h > 0.9) glyph = 2
      else if (h > 0.82) glyph = 1
      if (glyph === 0 && h > 0.5 && h < 0.62) color = C.gray
      // v1.1 size (step-4). Sit along the outer top of the frame
      // (IMG.y - frame.w) so a 22 px frame still carries the strip.
      const size = step - 4
      const frameW = (mode.frame && mode.frame.w) || 0
      drawGlyphTile(ctx, scale, IMG.x + i * step + 2,
        IMG.y - frameW, size, glyph, null, color)
    }
  }

  /**
   * Sparse squares + official glyphs around the frame (v1.1).
   * Tiles may sit on the frame edges; clusters add the corner piles.
   */
  function renderScatter (ctx, scale) {
    const mode = MODES[state.mode]
    let placed = 0
    for (let i = 0; i < GRID_COLS * GRID_ROWS && placed < mode.count; i++) {
      const col = Math.floor(hash(i, 1, mode.seed) * GRID_COLS)
      const row = Math.floor(hash(i, 2, mode.seed) * GRID_ROWS)
      const x = col * GRID_UNIT
      const y = row * GRID_UNIT
      const size = hash(col, row, mode.seed + 9) < 0.6
        ? GRID_UNIT * 0.7
        : GRID_UNIT
      // pad 0: tiles may sit on the frame, not inside the photo.
      if (hitsKeepZone(x, y, size) ||
        overlapsPhoto(x, y, size, 0)) continue
      const kind = hash(row, col, mode.seed + 4)
      if (kind < mode.glyphShare) {
        const glyph = mode.glyphs[Math.floor(kind * 977) % mode.glyphs.length]
        const isHanzi = glyph >= 2
        drawGlyphTile(ctx, scale, x, y, GRID_UNIT, glyph,
          isHanzi ? C.lime : null, isHanzi ? C.purple : mode.glyphColor)
      } else {
        ctx.fillStyle = mode.tiles[Math.floor(kind * 1000) % mode.tiles.length]
        ctx.fillRect(x + (GRID_UNIT - size) / 2, y + (GRID_UNIT - size) / 2,
          size, size)
      }
      placed++
    }
    const cluster = mode.cluster
    if (!cluster) return
    cluster.cells.forEach(function (cell, k) {
      ctx.fillStyle = cluster.colors[k % cluster.colors.length]
      ctx.fillRect(cluster.x + cell[0] * CLUSTER_CELL * cluster.dx,
        cluster.y + cell[1] * CLUSTER_CELL * cluster.dy,
        CLUSTER_CELL, CLUSTER_CELL)
    })
  }

  /**
   * Line-art / ASCII-like city skyline (banner reference 07): outlined
   * towers, dotted windows, antennas. Deterministic per seed.
   * @param {CanvasRenderingContext2D} ctx target
   * @param {number} x left
   * @param {number} y top
   * @param {number} w width
   * @param {number} h height
   * @param {number} seed layout seed
   * @param {string} line outline colour
   * @param {string} accent accent window colour
   */
  function drawSkyline (ctx, x, y, w, h, seed, line, accent) {
    let cursor = x
    let i = 0
    ctx.lineWidth = 1.5
    ctx.strokeStyle = line
    while (cursor < x + w) {
      const bw = 26 + Math.floor(hash(i, 5, seed) * 54)
      const bh = h * (0.35 + hash(i, 6, seed) * 0.65)
      const top = y + h - bh
      ctx.strokeRect(cursor + 0.75, top, bw - 4, bh)
      if (hash(i, 7, seed) > 0.7) {
        ctx.beginPath()
        ctx.moveTo(cursor + bw / 2 - 2, top)
        ctx.lineTo(cursor + bw / 2 - 2, top - 10)
        ctx.stroke()
      }
      for (let wy = top + 8; wy < y + h - 6; wy += 9) {
        for (let wx = cursor + 7; wx < cursor + bw - 10; wx += 8) {
          const r = hash(wx, wy, seed)
          if (r > 0.55) continue
          ctx.fillStyle = r < 0.04 ? accent : line
          ctx.fillRect(wx, wy, 2.5, 2.5)
        }
      }
      cursor += bw
      i++
    }
    ctx.fillStyle = line
    ctx.fillRect(x, y + h - 1, w, 1.5)
  }

  /**
   * v1.1 catalogue lockup: large 01/02/03 overlapping the top-left
   * of the frame, name on a dark plate beside it. Anchored to IMG
   * so it tracks the enlarged photo. Products 03 is tile grey.
   * Numbers get an 8 px outer black stroke (stroke width 16, then
   * fill on top so the stroke does not eat into the glyph).
   */
  function renderLabel (ctx) {
    const mode = MODES[state.mode]
    const numColor = mode.numColor || C.lime
    const numX = IMG.x - 30
    const numBase = IMG.y + 36
    const plateY = IMG.y - 44
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'left'
    ctx.font = '700 118px ' + FONT_FAMILY
    ctx.lineJoin = 'round'
    ctx.lineWidth = 16
    ctx.strokeStyle = C.black
    ctx.strokeText(mode.num, numX, numBase)
    ctx.fillStyle = numColor
    ctx.fillText(mode.num, numX, numBase)
    const plateX = numX + ctx.measureText(mode.num).width + 22
    ctx.font = '700 72px ' + FONT_FAMILY
    const plateW = ctx.measureText(mode.name).width + 40
    ctx.fillStyle = C.ink
    ctx.fillRect(plateX, plateY, plateW, 96)
    ctx.fillStyle = C.lime
    ctx.fillText(mode.name, plateX + 20, IMG.y + 30)
  }

  /** Shrink the font until the text fits `maxWidth`. */
  function fitFont (ctx, text, weight, size, maxWidth) {
    for (let fs = size; fs > 24; fs -= 2) {
      ctx.font = weight + ' ' + fs + 'px ' + FONT_FAMILY
      if (ctx.measureText(text).width <= maxWidth) return fs
    }
    return 24
  }

  /** Logo, tagline, title (canvas text only), event line. */
  function renderText (ctx) {
    // Original mushenzhen-full-green.svg, enlarged back toward the
    // v1.1 size so the wordmark reads on a phone. Stays clear of the
    // top-right tagline and the photo-frame catalogue label.
    if (logoImg) ctx.drawImage(logoImg, 24, 8, 352, 132)
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = C.lime
    ctx.textAlign = 'right'
    ctx.font = '700 22px ' + FONT_FAMILY
    const tagX = 1052
    ctx.fillText('Making in Shenzhen /', tagX, 50)
    ctx.fillText('Shenzhen in the Making', tagX, 80)
    ctx.textAlign = 'left'
    const title = (state.title || '').trim() || MSZ.DEFAULT_TITLE
    // v1.1 title typography (700 / 92 / 960), new default copy.
    fitFont(ctx, title, '700', 92, 960)
    ctx.fillText(title, 60, 1314)
    ctx.font = '400 24px ' + FONT_FAMILY
    ctx.fillStyle = C.gray
    ctx.fillText('A — CITY — FOR — MAKERS', 60, 1402)
    ctx.textAlign = 'right'
    ctx.fillStyle = C.lime
    ctx.fillText('11.29—12.18 · OCT-LOFT C2', 1020, 1402)
    ctx.textAlign = 'left'
  }

  /**
   * Render the whole poster.
   * @param {HTMLCanvasElement} canvas preview or export canvas
   * @param {number} scale canvas width / 1080
   */
  function renderAll (canvas, scale) {
    const ctx = canvas.getContext('2d')
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = C.black
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    if (state.img) MSZ.photo.renderPhoto(ctx, scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    renderFrame(ctx)
    renderStrip(ctx, scale)
    drawSkyline(ctx, 0, SKYLINE_Y, MSZ.CANVAS_W, SKYLINE_H, 3,
      SKYLINE_COLOR, C.lime)
    renderScatter(ctx, scale)
    renderLabel(ctx)
    renderText(ctx)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }

  MSZ.renderer = {
    renderAll,
    loadBrand,
    drawSkyline,
    drawCover: MSZ.photo.drawCover,
    loadImage: MSZ.util.loadImage,
    clearCache: MSZ.photo.clearCache,
  }
})(window.MSZ)
