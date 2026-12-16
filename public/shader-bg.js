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
    precision mediump float;
    uniform vec2 uRes;
    uniform vec2 uMouse;
    uniform float uTime;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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

      float drift = noise(p * 2.2 + vec2(uTime * 0.08, -uTime * 0.05));
      float drift2 = noise(p * 4.5 - vec2(uTime * 0.06, uTime * 0.04));
      float wave = drift * 0.65 + drift2 * 0.35;

      // Obsidian base (#0b0c0e)
      vec3 col = vec3(0.043, 0.047, 0.055);

      // Subtle atmospheric ember wave
      col += vec3(0.11, 0.02, 0.025) * smoothstep(0.42, 0.88, wave) * 0.65;

      // Interactive cursor spotlight
      float d = distance(p, m);
      float spot = smoothstep(0.55, 0.02, d);
      col += vec3(0.16, 0.035, 0.035) * spot * 0.9;

      // Crisp micro film grain
      float grain = (hash(gl_FragCoord.xy + fract(uTime) * 173.0) - 0.5) * 0.028;
      col += grain;

      // Edge vignette
      float vig = uv.x * uv.y * (1.0 - uv.x) * (1.0 - uv.y);
      col *= mix(0.76, 1.0, clamp(pow(16.0 * vig, 0.25), 0.0, 1.0));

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
  window.addEventListener('mousemove', (e) => {
    targetX = e.clientX * dpr;
    targetY = (window.innerHeight - e.clientY) * dpr;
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
