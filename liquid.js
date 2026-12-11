/* matter. wordmark as a glass shell of matcha: WebGL, one quad, one texture (R height, G mask, B shadow) */
(function () {
  var cv = document.getElementById('mx');
  if (!cv) return;
  var host = cv.parentNode;
  var gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var vs = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  var fs = [
    'precision highp float;varying vec2 v;uniform sampler2D T;uniform vec2 px;uniform float t,lv,tilt,wob;uniform vec2 lt;',
    'float H(vec2 u){return texture2D(T,u).r;}',
    'float hs(float n){return fract(sin(n*91.7)*43758.5);}',
    'void main(){',
    ' vec4 s=texture2D(T,v);float m=s.g,h=s.r;',
    ' vec3 plumD=vec3(.20,.02,.11);',
    ' float sh=s.b*(1.-m);',
    ' if(m<.003){gl_FragColor=vec4(plumD*sh*.55,sh*.55);return;}',
    ' float dx=H(v+vec2(px.x*2.,0.))-H(v-vec2(px.x*2.,0.));float dy=H(v+vec2(0.,px.y*2.))-H(v-vec2(0.,px.y*2.));',
    ' vec3 n=normalize(vec3(-dx*9.,dy*9.,1.));',
    ' vec3 L=normalize(vec3(lt,.9));vec3 E=vec3(0.,0.,1.);vec3 Hh=normalize(L+E);',
    ' float dif=clamp(dot(n,L),0.,1.);float fr=pow(1.-n.z,2.2);',
    ' vec2 r=v+n.xy*vec2(.018,-.03);',              /* refraction bends the surface around each letter */
    ' float x=r.x-.5;',
    ' float surf=lv+tilt*x+sin(r.x*22.+t*2.6)*.006*wob+sin(r.x*9.-t*1.7)*.009*wob;',
    ' float dep=r.y-surf;',
    ' float inL=smoothstep(-.0035,.0035,dep);',
    ' vec3 lime=vec3(.78,.88,.18),deep=vec3(.20,.42,.05),foam=vec3(.93,.96,.72);',
    ' vec3 liq=mix(lime,deep,clamp(h*.85+dep*1.1,0.,1.));',
    ' liq+=vec3(.55,.62,.12)*exp(-dep*38.)*.55;',       /* light pooling just under the surface */
    ' float fb=smoothstep(.0,.004,dep)*(1.-smoothstep(.012,.02,dep));liq=mix(liq,foam,fb*.85);',
    ' for(int i=0;i<14;i++){float fi=float(i);float bx=.08+.84*hs(fi);float sp=.05+.07*hs(fi+3.);float by=1.-fract(t*sp+hs(fi+7.));',
    '  float br=(1.2+2.2*hs(fi+11.))*px.y*3.;vec2 d2=(r-vec2(bx+sin(t+fi)*.004,by))*vec2(2.29,1.);float dd=length(d2);',
    '  float ring=smoothstep(br,br*.6,dd)-smoothstep(br*.7,br*.3,dd)*.6;liq+=vec3(.9,1.,.6)*ring*.5*step(surf+.02,by);}',
    ' vec3 air=mix(vec3(.43,.08,.28),vec3(.62,.30,.48),h*.4);',   /* empty part: plum-tinted glass */
    ' vec3 c=mix(air,liq,inL);',
    ' c*=.72+.42*dif;',
    ' c+=vec3(1.,.97,.9)*fr*.35;',
    ' float sp=pow(max(dot(n,Hh),0.),70.);float sp2=pow(max(dot(n,normalize(vec3(-lt*.6,1.))),0.),18.)*.18;',
    ' c+=vec3(1.)*(sp*1.1+sp2);',
    ' c*=1.-.25*smoothstep(.55,.0,m);',
    ' gl_FragColor=vec4(c*m,m);',
    '}'].join('\n');

  function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; }
  var pr = gl.createProgram();
  try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); } catch (e) { return; }
  gl.linkProgram(pr); gl.useProgram(pr);
  var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var pl = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['px', 't', 'lv', 'tilt', 'wob', 'lt'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });

  var img = new Image();
  img.onload = function () {
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform2f(U.px, 1 / img.width, 1 / img.height);
    size(); host.classList.add('gl-on'); start();
  };
  img.src = cv.getAttribute('data-map');

  function size() {
    var r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2);
    var w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  }
  addEventListener('resize', function () { size(); if (!run) draw(last); });

  /* the liquid: rests at a level, sways one way then the other, answers scroll and the pointer */
  var REST = .52, level = reduce ? REST : 1.05, fillAt = 0, ang = 0, vel = 0, kick = 0, lx = -.45, ly = .62, tlx = lx, tly = ly, wob = 1;
  var lastY = scrollY, run = false, vis = true, t0 = performance.now(), last = 0;
  addEventListener('scroll', function () { var y = scrollY; kick += Math.max(-1, Math.min(1, (y - lastY) / 60)) * .05; lastY = y; }, { passive: true });
  addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; tlx = -.9 + 1.8 * e.clientX / innerWidth; tly = .9 - 1.2 * e.clientY / innerHeight; kick += e.movementX * .00025; }, { passive: true });

  function draw(now) {
    var t = (now - t0) / 1000;
    gl.uniform1f(U.t, t); gl.uniform1f(U.lv, level); gl.uniform1f(U.tilt, ang); gl.uniform1f(U.wob, wob); gl.uniform2f(U.lt, lx, ly);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  var prev = 0;
  function frame(now) {
    if (!run) return;
    var dt = Math.min(.05, prev ? (now - prev) / 1000 : .016); prev = now;
    var t = (now - t0) / 1000;
    if (fillAt && now > fillAt) level += (REST - level) * Math.min(1, dt * 1.6);
    var target = .16 * Math.sin(t * 1.15) + kick;           /* one way, then the other */
    kick *= Math.pow(.2, dt);
    vel += ((target - ang) * 16 - vel * 3.2) * dt; ang += vel * dt;  /* spring: overshoot like a real slosh */
    wob = .7 + Math.min(1.6, Math.abs(vel) * 6);
    lx += (tlx - lx) * Math.min(1, dt * 3); ly += (tly - ly) * Math.min(1, dt * 3);
    draw(now); last = now;
    requestAnimationFrame(frame);
  }
  function start() {
    if (reduce) { ang = -.06; wob = .6; draw(t0 + 1500); return; }
    var go = function () { if (!fillAt) fillAt = performance.now() + 150; };
    if (!document.documentElement.classList.contains('veil-first') && !document.documentElement.classList.contains('veil-hold')) go();
    else { var iv = setInterval(function () { var vl = document.getElementById('veil'); if (!vl || vl.classList.contains('is-out') || getComputedStyle(vl).display === 'none') { clearInterval(iv); go(); } }, 60); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; toggle(); }).observe(cv);
    document.addEventListener('visibilitychange', toggle);
    toggle();
  }
  window.__mx = function () { return { run: run, level: level, ang: ang }; };
  function toggle() { var on = vis && !document.hidden; if (on && !run) { run = true; prev = 0; requestAnimationFrame(frame); } else if (!on) run = false; }
})();
