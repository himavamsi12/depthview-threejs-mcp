/*! threejs-boost runtime. Load it before any other script of the page:
 *  <script src="/boost.js" data-dpr="1.5" data-fps="30" data-active-fps="60"></script>
 *
 *  - caps the pixel ratio the page reads
 *  - draws at `fps` while nobody touches the page, at `active-fps` for a second after input
 *  - stops drawing canvases that are scrolled out of view
 *
 *  Only the GPU work is skipped. The page's own loop keeps running at full speed, so
 *  animations that move a fixed step per frame keep their speed, and DOM animations stay smooth.
 *  WebGL only: on a WebGPU page just the pixel ratio cap works.
 */
(() => {
  const tag = document.currentScript?.dataset ?? {};
  const set = { dpr: 1.5, fps: 30, activeFps: 60, ...(window.BOOST ?? {}) };
  for (const key of Object.keys(set)) if (tag[key] !== undefined) set[key] = Number(tag[key]);

  const LEARN = 30; // a target must be drawn in this many frames in a row before it may be skipped
  const stats = { drawnFrames: 0, skippedFrames: 0, offscreenFrames: 0 };
  let on = true;

  // ---- pixel ratio
  const own =
    Object.getOwnPropertyDescriptor(window, 'devicePixelRatio') ??
    Object.getOwnPropertyDescriptor(Window.prototype, 'devicePixelRatio');
  const realRatio = () => (own?.get ? own.get.call(window) : own?.value) || 1;
  Object.defineProperty(window, 'devicePixelRatio', {
    configurable: true,
    get: () => (on ? Math.min(realRatio(), set.dpr) : realRatio()),
  });

  // ---- which frame is this, and is it one we draw?
  let frame = 0, stamp = -1, last = -1e9, due = true, inFrame = 0, activeUntil = 0;
  const begin = (t) => {
    if (t === stamp) return;
    stamp = t;
    frame++;
    const fps = performance.now() < activeUntil ? set.activeFps : set.fps;
    due = !on || !fps || t - last >= 1000 / fps - 3;
    if (due) last = t;
    due ? stats.drawnFrames++ : stats.skippedFrames++;
  };
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = function (callback) {
    return raf.call(window, (t) => {
      begin(t);
      inFrame++;
      try { callback(t); } finally { inFrame--; }
    });
  };
  for (const type of ['pointerdown', 'pointermove', 'wheel', 'touchmove', 'keydown', 'scroll'])
    addEventListener(type, () => { activeUntil = performance.now() + 1000; }, { passive: true, capture: true });

  // ---- is the canvas in view?
  const outOfView = new WeakSet();
  const watcher = new IntersectionObserver(
    (entries) => { for (const e of entries) e.isIntersecting ? outOfView.delete(e.target) : outOfView.add(e.target); },
    { rootMargin: '120px' },
  );

  // ---- drawing calls
  // One-time work (baked maps, environment maps, a shadow map drawn once) must never be lost, so a
  // target is skipped only after it has been drawn in LEARN frames in a row.
  const contexts = new WeakMap(), found = [];
  const stateOf = (gl) => {
    let s = contexts.get(gl);
    if (!s) {
      contexts.set(gl, (s = { target: null, screen: {}, targets: new WeakMap(), textures: new WeakMap(), samplers: new WeakMap(), feedback: false }));
      found.push(s);
      if (gl.canvas instanceof HTMLCanvasElement) watcher.observe(gl.canvas);
    }
    return s;
  };
  // A simulation or a temporal effect reads what it drew one frame ago. Skipping such a target would
  // freeze or slow it, so when one is found, only the final picture is skipped on that page.
  const readsLastFrame = (gl, s) => {
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    if (!program) return false;
    let list = s.samplers.get(program);
    if (!list) {
      list = [];
      for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
        const u = gl.getActiveUniform(program, i);
        if (u && (u.type === gl.SAMPLER_2D || u.type === 0x8b62)) list.push(gl.getUniformLocation(program, u.name));
      }
      s.samplers.set(program, list);
    }
    const unit = gl.getParameter(gl.ACTIVE_TEXTURE);
    const found = list.some((at) => {
      gl.activeTexture(gl.TEXTURE0 + (gl.getUniform(program, at) | 0));
      const from = s.textures.get(gl.getParameter(gl.TEXTURE_BINDING_2D) ?? gl);
      return from && from.frame === frame - 1;
    });
    gl.activeTexture(unit);
    return found;
  };
  const skip = (gl, draws) => {
    if (!on || !inFrame) return false;
    const s = stateOf(gl);
    let run = s.screen;
    if (s.target) { run = s.targets.get(s.target); if (!run) s.targets.set(s.target, (run = {})); }
    if (run.frame !== frame) {
      run.count = run.frame >= frame - 1 ? run.count + 1 : 1;
      run.frame = frame;
    }
    if (run.count <= LEARN) {
      if (draws && s.target && !s.feedback && run.count > LEARN - 4) s.feedback = readsLastFrame(gl, s);
      return false;
    }
    if (outOfView.has(gl.canvas)) { stats.offscreenFrames++; return true; }
    return !due && !(s.target && s.feedback);
  };
  const DRAWS = ['clear', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced',
    'drawRangeElements', 'clearBufferfv', 'clearBufferiv', 'clearBufferuiv', 'clearBufferfi', 'blitFramebuffer'];
  for (const Context of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!Context) continue;
    const proto = Context.prototype;
    const bind = proto.bindFramebuffer;
    proto.bindFramebuffer = function (slot, buffer) {
      if (slot !== 0x8ca8) stateOf(this).target = buffer; // not READ_FRAMEBUFFER
      return bind.call(this, slot, buffer);
    };
    const attach = proto.framebufferTexture2D;
    proto.framebufferTexture2D = function (slot, point, kind, texture, level) {
      const s = stateOf(this);
      if (texture && s.target) {
        let run = s.targets.get(s.target);
        if (!run) s.targets.set(s.target, (run = {}));
        s.textures.set(texture, run);
      }
      return attach.call(this, slot, point, kind, texture, level);
    };
    for (const name of DRAWS) {
      const call = proto[name];
      const draws = name.startsWith('draw');
      if (call) proto[name] = function (...a) { return skip(this, draws) ? undefined : call.apply(this, a); };
    }
    const extension = proto.getExtension;
    proto.getExtension = function (name) {
      const ext = extension.call(this, name);
      if (ext && /multi_draw|instanced_arrays/i.test(name) && !ext.boosted) {
        const gl = this;
        ext.boosted = true;
        for (const key in ext) if (/^(multi)?draw/i.test(key) && typeof ext[key] === 'function') {
          const call = ext[key];
          ext[key] = (...a) => (skip(gl, true) ? undefined : call.apply(ext, a));
        }
      }
      return ext;
    };
  }

  window.__boost = { set, stats, get feedback() { return found.some((s) => s.feedback); }, get on() { return on; }, set on(v) { on = Boolean(v); } };
})();
