(() => {
  const canvas = document.getElementById('bgShader');
  if (!canvas) return;

  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) {
    canvas.style.display = 'none';
    return;
  }

  const vsSource = `
    attribute vec2 aPos;
    void main() {
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const fsSource = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform float uTime;

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / uRes.xy;
      float aspect = uRes.x / max(uRes.y, 1.0);

      vec2 p = uv;
      p.x *= aspect;

      vec2 m = uMouse / uRes.xy;
      m.x *= aspect;

      // Seamless periodic loop angle so time never overflows mobile float precision
      float loop = mod(uTime, 628.31853);
      vec2 flow1 = vec2(sin(loop * 0.22), cos(loop * 0.18)) * 1.15;
      vec2 flow2 = vec2(cos(loop * 0.15), -sin(loop * 0.24)) * 1.35;

      float drift = noise(p * 2.1 + flow1);
      float drift2 = noise(p * 3.8 + flow2);
      float wave = drift * 0.62 + drift2 * 0.38;

      // Obsidian base (#0b0c0e)
      vec3 col = vec3(0.043, 0.047, 0.055);

      // Continuous flowing atmospheric ember wave
      col += vec3(0.14, 0.025, 0.03) * smoothstep(0.36, 0.86, wave) * 0.72;

      // Dual continuous orbiting ambient glow lobes (smooth on mobile & desktop)
      vec2 orb1 = vec2((0.5 + 0.28 * sin(loop * 0.35)) * aspect, 0.5 + 0.24 * cos(loop * 0.27));
      vec2 orb2 = vec2((0.5 + 0.26 * cos(loop * 0.23)) * aspect, 0.5 + 0.28 * sin(loop * 0.31));
      float glow1 = smoothstep(0.72, 0.05, distance(p, orb1));
      float glow2 = smoothstep(0.68, 0.08, distance(p, orb2));
      col += vec3(0.13, 0.024, 0.028) * glow1 * 0.58;
      col += vec3(0.06, 0.045, 0.065) * glow2 * 0.35;

      // Interactive cursor / touch spotlight
      float d = distance(p, m);
      float spot = smoothstep(0.55, 0.02, d);
      col += vec3(0.15, 0.032, 0.032) * spot * 0.85;

      // Subtle micro film grain
      float grain = (hash(gl_FragCoord.xy + vec2(sin(loop * 1.7), cos(loop * 2.3)) * 24.0) - 0.5) * 0.022;
      col += grain;

      // Edge vignette
      float vig = uv.x * uv.y * (1.0 - uv.x) * (1.0 - uv.y);
      col *= mix(0.74, 1.0, clamp(pow(16.0 * vig, 0.25), 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
    return sh;
  }

  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    canvas.style.display = 'none';
    return;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    canvas.style.display = 'none';
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uMouse = gl.getUniformLocation(prog, 'uMouse');
  const uTime = gl.getUniformLocation(prog, 'uTime');

  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let targetX = window.innerWidth * 0.65 * dpr;
  let targetY = window.innerHeight * 0.45 * dpr;
  let curX = targetX;
  let curY = targetY;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  resize();
  window.addEventListener('resize', resize);

  const setPointer = (x, y) => {
    targetX = x * dpr;
    targetY = (window.innerHeight - y) * dpr;
  };
  window.addEventListener('mousemove', (e) => setPointer(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches[0]) setPointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now();

  function frame(now) {
    curX += (targetX - curX) * 0.06;
    curY += (targetY - curY) * 0.06;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform2f(uMouse, curX, curY);
    gl.uniform1f(uTime, prefersReduced ? 0.0 : (now - start) * 0.001);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!prefersReduced) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();