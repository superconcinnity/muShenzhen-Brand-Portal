/* eslint comma-dangle: ["error", "always-multiline"] */
/**
 * Splash + loading animation, redrawn from the 2.3 MB reference GIF as a
 * tiny canvas effect (no image frames shipped): a field of slashes that
 * swirls out from the centre, a lime tile wipe, then the white logo.
 * Canvas 2D only; honours prefers-reduced-motion.
 */
;(function (MSZ) {
  'use strict'

  const CELL = 18
  const INTRO_MS = 1900
  const LOOP_MS = 2400
  const WIPE_START = 0.45
  const WIPE_END = 0.7
  const LIME = '#DFFF2F'

  const rafIds = {} // canvas id -> requestAnimationFrame id

  /** @returns {boolean} true when the user asks for less motion */
  function isReducedMotion () {
    return !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }

  /**
   * Fit the canvas backing store to its CSS box (DPR capped at 1.5).
   * @param {HTMLCanvasElement} canvas target
   * @returns {{w: number, h: number}} CSS size in pixels
   */
  function fitCanvas (canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = Math.max(1, Math.round(w * dpr))
    canvas.height = Math.max(1, Math.round(h * dpr))
    canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0)
    return { w, h }
  }

  /**
   * Draw one frame of the slash field.
   * @param {CanvasRenderingContext2D} ctx target
   * @param {number} w CSS width
   * @param {number} h CSS height
   * @param {number} t progress 0..1
   * @param {boolean} hasWipe include the lime tile wipe
   */
  function drawFrame (ctx, w, h, t, hasWipe) {
    const cx = w / 2
    const cy = h / 2
    const maxR = Math.sqrt(cx * cx + cy * cy)
    const reveal = Math.min(1, t / 0.4) * maxR * 1.05
    const fadeOut = Math.max(0, Math.min(1, (t - 0.7) / 0.25))
    const wipeT = (t - WIPE_START) / (WIPE_END - WIPE_START)
    ctx.clearRect(0, 0, w, h)
    ctx.lineWidth = 1.4
    ctx.lineCap = 'butt'
    for (let y = CELL / 2; y < h; y += CELL) {
      for (let x = CELL / 2; x < w; x += CELL) {
        const dx = x - cx
        const dy = y - cy
        const dist = Math.sqrt(dx * dx + dy * dy)
        const edge = Math.max(0, Math.min(1, (reveal - dist) / 60))
        const lime = hasWipe && wipeT > 0 && wipeT < 1.2 &&
          x / w < wipeT && x / w > wipeT - 0.5
        if (lime) {
          ctx.fillStyle = LIME
          ctx.fillRect(x - CELL / 2 + 1, y - CELL / 2 + 1, CELL - 2, CELL - 2)
          continue
        }
        const alpha = edge * (1 - fadeOut) * Math.max(0, 1 - dist / maxR * 0.6)
        if (alpha < 0.03) continue
        // swirl first, relaxing to a calm diagonal as time passes
        const swirl = Math.atan2(dy, dx) + Math.PI / 2
        const angle = swirl * (1 - t) + (-Math.PI / 4) * t
        const len = CELL * 0.42
        ctx.strokeStyle = 'rgba(255,255,255,' + alpha.toFixed(2) + ')'
        ctx.beginPath()
        ctx.moveTo(x - Math.cos(angle) * len, y - Math.sin(angle) * len)
        ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len)
        ctx.stroke()
      }
    }
  }

  /**
   * Stop the animation running on a canvas.
   * @param {string} canvasId id of the canvas
   */
  function stop (canvasId) {
    if (rafIds[canvasId]) cancelAnimationFrame(rafIds[canvasId])
    rafIds[canvasId] = 0
  }

  /**
   * Run an animation on a canvas.
   * @param {HTMLCanvasElement} canvas target
   * @param {{duration: number, isLoop: boolean, hasWipe: boolean,
   *   onProgress?: function, onDone?: function}} options settings
   */
  function run (canvas, options) {
    stop(canvas.id)
    const size = fitCanvas(canvas)
    const ctx = canvas.getContext('2d')
    if (isReducedMotion()) {
      drawFrame(ctx, size.w, size.h, 0.3, false)
      if (options.onProgress) options.onProgress(1)
      if (options.onDone) options.onDone()
      return
    }
    const start = performance.now()
    function tick (now) {
      let t = (now - start) / options.duration
      if (options.isLoop) t = t % 1
      if (!options.isLoop && t >= 1) {
        rafIds[canvas.id] = 0
        drawFrame(ctx, size.w, size.h, 1, options.hasWipe)
        if (options.onProgress) options.onProgress(1)
        if (options.onDone) options.onDone()
        return
      }
      drawFrame(ctx, size.w, size.h, t, options.hasWipe)
      if (options.onProgress) options.onProgress(t)
      rafIds[canvas.id] = requestAnimationFrame(tick)
    }
    rafIds[canvas.id] = requestAnimationFrame(tick)
  }

  /**
   * One-shot launch splash.
   * @param {HTMLCanvasElement} canvas splash canvas
   * @param {function(number): void} onProgress progress 0..1 callback
   * @param {function(): void} onDone called when finished
   */
  function playIntro (canvas, onProgress, onDone) {
    run(canvas, {
      duration: INTRO_MS,
      isLoop: false,
      hasWipe: true,
      onProgress,
      onDone,
    })
  }

  /**
   * Looping loader (no lime wipe) used while the cut-out model runs.
   * @param {HTMLCanvasElement} canvas loader canvas
   */
  function startLoop (canvas) {
    run(canvas, { duration: LOOP_MS, isLoop: true, hasWipe: false })
  }

  MSZ.splash = { playIntro, startLoop, stop }
})(window.MSZ)
