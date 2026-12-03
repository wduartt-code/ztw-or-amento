// Capa: luz de borda estilo nova Siri (WebGL puro, um shader em tela cheia)
// linha fina e luminosa junto à borda + brilho suave para dentro; segue o retângulo da tela (cantos retos)
(() => {
  const hero = document.querySelector('.hero');
  const canvas = hero.querySelector('.hero__gl');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return; // sem WebGL: capa fica preta, texto intacto
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fragment = `
    precision highp float;
    uniform vec2 uRes;                  // px do dispositivo
    uniform float uTime, uIntro, uPx;   // uPx = px do dispositivo por px CSS
    uniform vec3 uMouse;                // xy: mouse (px do dispositivo), z: força do ímã 0..1
    const float TAU = 6.2831853;

    // Apple Intelligence, cíclica; a volta passa pelo magenta (sem faixa cinza entre azul e laranja)
    vec3 pal(float t) {
      t = fract(t) * 5.0;
      vec3 a = vec3(1.00, .73, .44), b = vec3(1.00, .40, .47), c = vec3(.74, .51, .95),
           d = vec3(.55, .62, 1.00), e = vec3(.93, .45, .82);
      if (t < 1.) return mix(a, b, smoothstep(0., 1., t));
      if (t < 2.) return mix(b, c, smoothstep(1., 2., t));
      if (t < 3.) return mix(c, d, smoothstep(2., 3., t));
      if (t < 4.) return mix(d, e, smoothstep(3., 4., t));
      return mix(e, a, smoothstep(4., 5., t));
    }
    // soma de luz de duas bordas ("screen"): cantos retos e sem vinco na diagonal
    float screen2(vec2 g) { return 1. - (1. - g.x) * (1. - g.y); }

    void main() {
      vec2 px = gl_FragCoord.xy;
      vec2 d = min(px, uRes - px) / uPx;          // distância (px CSS) até a borda, em x e em y
      float m = min(uRes.x, uRes.y) / uPx;        // menor lado da tela (px CSS)
      vec2 c = px - uRes * .5;
      float s = atan(c.y, c.x) / TAU + .5;        // posição ao longo da borda, 0..1 (base = .25)
      float t = uTime;

      // brilho que corre pela borda + respiração discreta
      float w1 = .5 + .5 * sin(TAU * (s * 2. - t * .16));
      float w2 = .5 + .5 * sin(TAU * (s * 3. + t * .10) + 1.3);
      float w = (.6 + .4 * (.6 * w1 + .4 * w2)) * (.92 + .08 * sin(t * 1.6));

      // ímã: perto do mouse a luz alcança mais longe e fica um pouco mais forte → estica em direção ao cursor
      vec2 toM = (px - uMouse.xy) / uPx;
      float L = m * .3;
      float near = uMouse.z * exp(-dot(toM, toM) / (2. * L * L));

      float line = screen2(exp(-d / (1.6 + 1.2 * w)));                          // linha luminosa: ~2-3 px
      float soft = screen2(exp(-d / (m * (.036 + .018 * w) * (1. + 1.8 * near))));  // brilho: ~35-50 px numa tela de 900
      float haze = screen2(exp(-d / (m * .13 * (1. + near))));                  // difusão leve

      // abertura: surge devagar na base e sobe pelas laterais, com a frente bem difusa (sem "linha correndo")
      float dist = abs(fract(s + .25) - .5);                       // 0 na base, .5 no topo
      float front = uIntro * .72;
      float reveal = 1. - smoothstep(front - .22, front, dist);

      vec3 col = mix(pal(s + t * .035), pal(s * 2. - t * .05 + .3), .3 * w2);
      vec3 glow = col * (line * .55 + soft * .4 + haze * .1) * w * (1. + .35 * near) * reveal;
      glow += (fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;  // pontilhado: sem faixas no escuro
      gl_FragColor = vec4(glow, 1.);
    }`;

  const shader = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fragment));
  gl.bindAttribLocation(prog, 0, 'p');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // 1 triângulo cobre a tela
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const [uRes, uTime, uIntro, uPx, uMouse] = ['uRes', 'uTime', 'uIntro', 'uPx', 'uMouse'].map((n) => gl.getUniformLocation(prog, n));

  const pr = Math.min(devicePixelRatio, 1.5);
  gl.uniform1f(uPx, pr);
  const resize = () => {
    canvas.width = Math.round(canvas.clientWidth * pr);
    canvas.height = Math.round(canvas.clientHeight * pr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  };
  resize();
  addEventListener('resize', resize);

  // ímã: segue o mouse com inércia; some quando o mouse sai da janela (toque não conta)
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, force: 0, seen: false };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    Object.assign(mouse, { tx: e.clientX, ty: e.clientY, on: 1 });
    if (!mouse.seen) Object.assign(mouse, { x: e.clientX, y: e.clientY, seen: true });
  });
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) mouse.on = 0; });

  // só desenha com a capa na tela (o deck esconde as outras seções com visibility: hidden); o tempo pausa junto
  let t = 0, last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    if (hero.style.visibility === 'hidden') return;
    t += dt;
    gl.uniform1f(uTime, reduced ? 2 : t);
    const x = Math.min(1, t / 2);                                      // entrada da luz: 2 s, começa e termina devagar
    gl.uniform1f(uIntro, reduced ? 1 : x * x * (3 - 2 * x));
    const k = 1 - Math.exp(-dt * 6);                                  // inércia do ímã (~0,2 s)
    mouse.x += (mouse.tx - mouse.x) * k;
    mouse.y += (mouse.ty - mouse.y) * k;
    mouse.force += ((reduced ? 0 : mouse.on) - mouse.force) * (1 - Math.exp(-dt * 3));
    const r = canvas.getBoundingClientRect();
    gl.uniform3f(uMouse, (mouse.x - r.left) * pr, (r.bottom - mouse.y) * pr, mouse.force);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    hero.classList.add('gl-ready');
  };
  requestAnimationFrame(frame);
})();
