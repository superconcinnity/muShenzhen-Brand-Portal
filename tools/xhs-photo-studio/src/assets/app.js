/* eslint comma-dangle: ["error", "always-multiline"] */
/**
 * muShenzhen photo studio: UI wiring. Classic script (no modules).
 * State lives in MSZ.state; drawing in renderer.js; container calls in
 * host-bridge.js; cut-out in segmentation.js / object-cutout.js.
 */
;(function (MSZ) {
  'use strict'

  const state = MSZ.state
  const C = MSZ.C
  const PALETTES = MSZ.PALETTES
  const NOTE_CONTENT = MSZ.NOTE_CONTENT
  const MAX_TITLE_LENGTH = 20
  const FALLBACK_NOTE_TITLE = 'muShenzhen 2026'
  const STATUS_MS = 2600
  const MAX_PREVIEW_PX = 1080
  const SPLASH_HOLD_MS = 450
  const HOME_SKYLINE_COLOR = '#3b3b3b'

  let previewEl = null
  let isRenderPending = false
  let statusTimer = null
  let lastFocusEl = null

  /**
   * @param {string} id element id
   * @returns {HTMLElement} the element (throws early if the markup drifts)
   */
  function $ (id) {
    const el = document.getElementById(id)
    if (!el) throw new Error('missing element #' + id)
    return el
  }

  // ---------- home view ----------

  /**
   * Scatter small brand squares over the home skyline (original cover
   * layout). Glyphs inside are the official Main-strip SVGs: slash,
   * hourglass, 深, boxed 圳. Squares are smaller and a bit more
   * numerous than v1.1.
   */
  function buildHomeTiles () {
    const box = $('homeTiles')
    // [left %, top %, size px, square colour, glyph?, glyph colour]
    const items = [
      [6, 9, 12, C.gray],
      [78, 6, 12, C.purple],
      [90, 32, 11, C.lime],
      [30, 24, 13, C.lime],
      [62, 18, 12, C.purple],
      [48, 36, 11, C.purple],
      [88, 58, 12, C.lime],
      [36, 84, 11, C.gray],
      [12, 56, 14, C.lime, 2, C.purple],
      [52, 64, 14, C.lime, 3, C.purple],
      [80, 76, 14, C.lime, 2, C.purple],
      [22, 78, 14, C.lime, 3, C.purple],
      [68, 52, 14, C.purple, 0, C.lime],
      [8, 70, 14, C.purple, 1, C.lime],
      [94, 48, 13, C.gray, 0, C.lime],
      [40, 70, 13, C.gray, 1, C.lime],
    ]
    const frag = document.createDocumentFragment()
    items.forEach(function (item) {
      const el = document.createElement('i')
      el.style.left = item[0] + '%'
      el.style.top = item[1] + '%'
      el.style.width = item[2] + 'px'
      el.style.height = item[2] + 'px'
      el.style.background = item[3]
      if (item.length > 4 && item[4] != null) {
        el.className = 'gl g' + item[4]
        el.style.color = item[5]
      }
      frag.appendChild(el)
    })
    box.appendChild(frag)
  }

  // ---------- splash / loader / skyline ----------

  /** Draw the line-art skyline on the home screen (banner ref 07). */
  function drawHomeSkyline () {
    const canvas = $('homeSkyline')
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    canvas.width = w
    canvas.height = h
    MSZ.renderer.drawSkyline(canvas.getContext('2d'), 0, 0, w, h, 8,
      HOME_SKYLINE_COLOR, C.lime)
  }

  /** Remove the launch splash (also reachable by tapping it). */
  function dismissSplash () {
    const el = document.getElementById('splash')
    if (!el) return
    MSZ.splash.stop('splashCanvas')
    el.parentNode.removeChild(el)
  }

  /** Play the launch splash; a tap skips it. */
  function startSplash () {
    const el = document.getElementById('splash')
    if (!el) return
    el.addEventListener('click', dismissSplash)
    MSZ.splash.playIntro($('splashCanvas'), null, function () {
      setTimeout(dismissSplash, SPLASH_HOLD_MS)
    })
  }

  /** @param {boolean} isVisible show the looping cut-out loader */
  function setLoader (isVisible) {
    const el = $('loader')
    if (!isVisible) {
      el.className = 'loader hidden'
      MSZ.splash.stop('loaderCanvas')
      return
    }
    el.className = 'loader'
    MSZ.splash.startLoop($('loaderCanvas'))
  }

  // ---------- preview ----------

  /** Fit the 3:4 preview canvas as large as the stage allows. */
  function layoutPreview () {
    const stage = $('stage')
    const availW = stage.clientWidth - 8
    const availH = stage.clientHeight - 8
    const cssW = Math.min(availW, availH * 3 / 4)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const pxW = Math.min(MAX_PREVIEW_PX, Math.round(cssW * dpr))
    previewEl.style.width = Math.round(cssW) + 'px'
    previewEl.style.height = Math.round(cssW * 4 / 3) + 'px'
    previewEl.width = pxW
    previewEl.height = Math.round(pxW * 4 / 3)
    requestRender()
  }

  /** Coalesce redraws into one animation frame. */
  function requestRender () {
    if (isRenderPending) return
    isRenderPending = true
    requestAnimationFrame(function () {
      isRenderPending = false
      try {
        MSZ.renderer.renderAll(previewEl, previewEl.width / MSZ.CANVAS_W)
      } catch (err) {
        setStatus('预览生成失败，请换一张照片试试')
        if (window.console) console.warn('render failed:', err.message)
      }
    })
  }

  /**
   * Show a short message over the preview (live region).
   * @param {string} message text, empty string hides it
   * @param {boolean} [isSticky] keep until replaced
   */
  function setStatus (message, isSticky) {
    const el = $('status')
    clearTimeout(statusTimer)
    if (!message) {
      el.className = 'status hidden'
      return
    }
    el.textContent = message
    el.className = 'status'
    if (isSticky) return
    statusTimer = setTimeout(function () {
      el.className = 'status hidden'
    }, STATUS_MS)
  }

  /** Sync the cut-out toggle label and hint with state. */
  function updateCutoutInfo () {
    const info = $('cutoutInfo')
    const btn = $('cutoutToggle')
    btn.textContent = state.isCutoutOn ? '物件抠图 · 开' : '物件抠图 · 关'
    btn.className = state.isCutoutOn ? 'chip on' : 'chip'
    btn.setAttribute('aria-pressed', String(state.isCutoutOn))
    if (!state.isCutoutOn) {
      info.textContent = '整张照片做双色处理'
    } else if (state.maskSource === 'ai') {
      info.textContent = '已自动识别人物（本机计算）'
    } else if (state.maskSource === 'object') {
      info.textContent = '已自动识别物件（本机计算）'
    } else if (state.maskSource === 'pending') {
      info.textContent = '正在识别物件…'
    } else {
      info.textContent = '居中遮罩（自动抠图不可用时的兜底）'
    }
  }

  // ---------- cut-out ----------

  /**
   * Run object cut-out (sync, classic) then the person model.
   * A confident person mask wins; otherwise the object mask is kept.
   * Falls back to the centre ellipse if both fail.
   */
  /** Mark the cut-out pipeline finished (person model settled). */
  function setSegDone () {
    state.isSegDone = true
    applyDefaultModeIfNeeded()
  }

  /**
   * Map the finished cut-out to a default catalogue mode, once per
   * photo, unless the user already picked a mode for this photo.
   * Person -> Makers, object -> Products, otherwise Moments.
   */
  function applyDefaultModeIfNeeded () {
    if (state.userPickedMode) return
    let mode = 'moments'
    if (state.maskSource === 'ai') mode = 'makers'
    else if (state.maskSource === 'object') mode = 'products'
    state.mode = mode
    syncModeButtons()
  }

  /** Keep the 01 / 02 / 03 buttons in sync with state.mode. */
  function syncModeButtons () {
    const btns = $('modeSeg').querySelectorAll('button')
    for (let i = 0; i < btns.length; i++) {
      const isOn = btns[i].getAttribute('data-mode') === state.mode
      btns[i].className = isOn ? 'on' : ''
      btns[i].setAttribute('aria-pressed', String(isOn))
    }
  }

  function runSegmentation () {
    if (!state.img || !state.isCutoutOn) return
    const token = ++state.segToken
    state.isSegDone = false
    let objectMask = null
    try {
      objectMask = MSZ.objectCutout.compute(state.img)
    } catch (err) {
      if (window.console) console.warn('object cutout:', err.message)
    }
    if (token !== state.segToken) return
    if (objectMask) {
      state.mask = objectMask
      state.maskSource = 'object'
      updateCutoutInfo()
      requestRender()
      setStatus('正在精细识别…', true)
      setLoader(false)
    } else {
      state.mask = null
      state.maskSource = 'pending'
      updateCutoutInfo()
      setStatus('正在识别物件…', true)
      setLoader(true)
    }
    MSZ.segmentation.segment(state.img).then(function (mask) {
      if (token !== state.segToken) return
      setLoader(false)
      if (MSZ.segmentation.isPersonMask(mask)) {
        state.mask = mask
        state.maskSource = 'ai'
        updateCutoutInfo()
        setStatus('人物识别完成')
        setSegDone()
        requestRender()
        return
      }
      if (objectMask) {
        state.mask = objectMask
        state.maskSource = 'object'
        updateCutoutInfo()
        setStatus('物件识别完成')
        setSegDone()
        requestRender()
        return
      }
      state.mask = null
      state.maskSource = 'center'
      updateCutoutInfo()
      setStatus('未能识别物件，已改用居中遮罩')
      setSegDone()
      requestRender()
    }).catch(function (err) {
      if (token !== state.segToken) return
      setLoader(false)
      if (objectMask) {
        state.mask = objectMask
        state.maskSource = 'object'
        updateCutoutInfo()
        setStatus('物件识别完成')
        setSegDone()
        requestRender()
        return
      }
      state.mask = null
      state.maskSource = 'center'
      updateCutoutInfo()
      setStatus('当前设备无法自动抠图，已改用居中遮罩')
      setSegDone()
      if (window.console) console.warn('segmentation fallback:', err.message)
      requestRender()
    })
  }

  // ---------- file input ----------

  /** Switch from the home view to the editor. */
  function showEditor () {
    $('home').className = 'view hidden'
    $('editor').className = 'view'
    updateCutoutInfo()
    layoutPreview()
  }

  /**
   * Handle a photo chosen from either file input.
   * @param {Event} ev change event
   */
  function handleFileChange (ev) {
    const file = ev.target.files && ev.target.files[0]
    ev.target.value = ''
    if (!file) return
    if (file.type && file.type.indexOf('image/') !== 0) {
      alert('请选择图片文件')
      return
    }
    const url = URL.createObjectURL(file)
    MSZ.renderer.loadImage(url).then(function (img) {
      if (state.imgUrl) URL.revokeObjectURL(state.imgUrl)
      state.img = img
      state.imgUrl = url
      state.mask = null
      state.maskSource = state.isCutoutOn ? 'pending' : null
      state.userPickedMode = false
      MSZ.renderer.clearCache()
      showEditor()
      runSegmentation()
    }, function () {
      URL.revokeObjectURL(url)
      alert('这张图片读取失败，请换一张试试')
    })
  }

  // ---------- publish / save ----------

  /**
   * @returns {string} note title: user title (max 20) or the default
   */
  function getNoteTitle () {
    const title = (state.title || '').trim() || FALLBACK_NOTE_TITLE
    return title.slice(0, MAX_TITLE_LENGTH)
  }

  /** @param {boolean} isBusy disable the action buttons while working */
  function setBusy (isBusy) {
    state.isBusy = isBusy
    $('publishBtn').disabled = isBusy
    $('saveBtn').disabled = isBusy
  }

  /**
   * Open the result dialog (plain text only, no HTML parsing).
   * @param {string} text message
   * @param {string|null} imgUrl poster preview data URL
   * @param {boolean} hasTags show the copyable hashtags
   */
  function showModal (text, imgUrl, hasTags) {
    const img = $('modalImg')
    lastFocusEl = document.activeElement
    $('modalText').textContent = text
    if (imgUrl) {
      img.src = imgUrl
      img.className = ''
    } else {
      img.removeAttribute('src')
      img.className = 'hidden'
    }
    $('modalTags').className = hasTags ? 'sel' : 'sel hidden'
    $('modal').className = 'modal'
    $('modalClose').focus()
  }

  /** Close the dialog and restore focus. */
  function handleModalClose () {
    $('modal').className = 'modal hidden'
    if (lastFocusEl && typeof lastFocusEl.focus === 'function') {
      lastFocusEl.focus()
    }
  }

  /** Publish button: open the Xiaohongshu publish page. */
  function handlePublish () {
    if (!state.img || state.isBusy) return
    if (!MSZ.host.canPublish()) {
      showModal('当前环境不能直接发布（需在小红书 App 内打开小工具）。' +
        '可以先保存图片，再手动发布并带上下面的话题：',
      MSZ.host.exportDataUrl(), true)
      return
    }
    setBusy(true)
    setStatus('正在生成图片…', true)
    let dataUrl
    try {
      dataUrl = MSZ.host.exportDataUrl()
    } catch (err) {
      setBusy(false)
      setStatus('图片生成失败，请重试')
      return
    }
    MSZ.host.publishNote({
      title: getNoteTitle(),
      content: NOTE_CONTENT,
      dataUrl,
    }).then(function () {
      setStatus('已打开发布页')
    }, function (err) {
      const detail = err && err.errMsg ? '（' + err.errMsg + '）' : ''
      setStatus('')
      showModal('发布页没有打开' + detail +
        '。可以先保存图片，再手动发布并带上话题：', null, true)
    }).then(function () { setBusy(false) })
  }

  /** Save button: write the poster to the system album. */
  function handleSave () {
    if (!state.img || state.isBusy) return
    setBusy(true)
    const dataUrl = MSZ.host.exportDataUrl()
    MSZ.host.saveToAlbum(dataUrl).then(function (isSaved) {
      if (isSaved) {
        setStatus('已保存到相册')
        return
      }
      showModal('当前环境不能直接存相册（需小红书 9.42 及以上版本）。' +
        '下面是导出的海报：', dataUrl, false)
    }, function (err) {
      const detail = err && err.errMsg ? '：' + err.errMsg : ''
      setStatus('保存失败' + detail)
    }).then(function () { setBusy(false) })
  }

  // ---------- panel ----------

  /** Build the palette swatches, including original colour last. */
  function buildPalettes () {
    const row = $('paletteRow')
    PALETTES.forEach(function (palette, index) {
      const btn = document.createElement('button')
      const isOn = index === state.palette
      btn.type = 'button'
      if (palette.original) {
        btn.className = 'pal orig' + (isOn ? ' on' : '')
        btn.setAttribute('aria-label', '原图颜色')
      } else {
        const dark = document.createElement('i')
        const light = document.createElement('i')
        btn.className = 'pal' + (isOn ? ' on' : '')
        btn.setAttribute('aria-label', '双色配色：' + palette.name)
        dark.style.background = palette.dark
        light.style.background = palette.light
        btn.appendChild(dark)
        btn.appendChild(light)
      }
      btn.setAttribute('aria-pressed', String(isOn))
      btn.addEventListener('click', function () {
        handlePaletteClick(index)
      })
      row.appendChild(btn)
    })
  }

  /** @param {number} index chosen palette index */
  function handlePaletteClick (index) {
    const all = $('paletteRow').querySelectorAll('.pal')
    state.palette = index
    for (let i = 0; i < all.length; i++) {
      const orig = PALETTES[i].original ? ' orig' : ''
      all[i].className = 'pal' + orig + (i === index ? ' on' : '')
      all[i].setAttribute('aria-pressed', String(i === index))
    }
    requestRender()
  }

  /** @param {Event} ev click on a Makers / Moments / Products button */
  function handleModeClick (ev) {
    state.userPickedMode = true
    state.mode = ev.currentTarget.getAttribute('data-mode')
    syncModeButtons()
    requestRender()
  }

  /** Cut-out toggle. */
  function handleCutoutToggle () {
    state.isCutoutOn = !state.isCutoutOn
    if (state.isCutoutOn && !state.mask && state.maskSource !== 'center') {
      runSegmentation()
    }
    updateCutoutInfo()
    requestRender()
  }

  /** @param {Event} ev input on the title field */
  function handleTitleInput (ev) {
    state.title = ev.target.value
    requestRender()
  }

  /**
   * @param {string} id range input id
   * @param {string} key state key to write
   * @param {number} divisor slider value / divisor = state value
   */
  function bindSlider (id, key, divisor) {
    const el = $(id)
    state[key] = Number(el.value) / divisor
    el.addEventListener('input', function () {
      state[key] = Number(el.value) / divisor
      requestRender()
    })
  }

  /** Close the dialog with Escape. */
  function handleKeydown (ev) {
    if (ev.key === 'Escape' && $('modal').className === 'modal') {
      handleModalClose()
    }
  }

  /** Attach every event listener. */
  function bindEvents () {
    const modeBtns = $('modeSeg').querySelectorAll('button')
    $('fileInput').addEventListener('change', handleFileChange)
    $('fileInput2').addEventListener('change', handleFileChange)
    $('titleInput').addEventListener('input', handleTitleInput)
    for (let i = 0; i < modeBtns.length; i++) {
      modeBtns[i].addEventListener('click', handleModeClick)
    }
    $('cutoutToggle').addEventListener('click', handleCutoutToggle)
    bindSlider('brightness', 'brightness', 100)
    bindSlider('contrast', 'contrast', 100)
    bindSlider('threshold', 'threshold', 100)
    bindSlider('softness', 'softness', 100)
    $('publishBtn').addEventListener('click', handlePublish)
    $('saveBtn').addEventListener('click', handleSave)
    $('modalClose').addEventListener('click', handleModalClose)
    document.addEventListener('keydown', handleKeydown)
    window.addEventListener('resize', function () {
      if (state.img) layoutPreview()
    })
  }

  /** Entry point. */
  function boot () {
    previewEl = $('preview')
    buildHomeTiles()
    drawHomeSkyline()
    startSplash()
    buildPalettes()
    bindEvents()
    MSZ.renderer.loadBrand().then(function () {
      if (state.img) requestRender()
    })
    // Dev-only hook used by the headless screenshot scripts.
    window.__msz = {
      state,
      exportDataUrl: MSZ.host.exportDataUrl,
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot)
  } else {
    boot()
  }
})(window.MSZ)
