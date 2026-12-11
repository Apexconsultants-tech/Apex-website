const vertexSource = `
  attribute vec2 position;
  varying vec2 point;
  void main() {
    point = position;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision mediump float;
  varying vec2 point;
  uniform sampler2D earth;
  uniform float longitude;

  void main() {
    float radiusSquared = dot(point, point);
    if (radiusSquared > 1.0) discard;

    // Recover the front hemisphere from its orthographic projection.
    vec3 normal = vec3(point, sqrt(1.0 - radiusSquared));
    const float tilt = 0.32;
    vec3 tilted = vec3(
      normal.x,
      cos(tilt) * normal.y + sin(tilt) * normal.z,
      -sin(tilt) * normal.y + cos(tilt) * normal.z
    );
    vec2 uv = vec2(
      fract(0.5 + (atan(tilted.x, tilted.z) + longitude) / 6.2831853),
      0.5 - asin(clamp(tilted.y, -1.0, 1.0)) / 3.1415927
    );

    vec3 color = texture2D(earth, uv).rgb;
    float light = max(dot(normal, normalize(vec3(-0.55, 0.5, 0.75))), 0.0);
    float rim = pow(1.0 - normal.z, 3.0);
    color *= 0.30 + 0.78 * light;
    color += vec3(0.10, 0.28, 0.48) * rim * (0.30 + 0.70 * light);
    gl_FragColor = vec4(color, 1.0);
  }
`;

function createRenderer(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
  if (!gl) return;

  const program = gl.createProgram();
  const vertices = gl.createBuffer();
  const texture = gl.createTexture();
  if (!program || !vertices || !texture) return;

  const shaders = [
    { type: gl.VERTEX_SHADER, source: vertexSource },
    { type: gl.FRAGMENT_SHADER, source: fragmentSource },
  ];
  for (const { type, source } of shaders) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return;
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }

  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  if (gl.getError() !== gl.NO_ERROR) return;

  const angle = gl.getUniformLocation(program, "longitude");
  return (longitude: number, size: number) => {
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    gl.viewport(0, 0, size, size);
    gl.uniform1f(angle, longitude);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

async function initGlobe() {
  const globe = document.querySelector<HTMLElement>("[data-globe-wrap]");
  const canvas = globe?.querySelector<HTMLCanvasElement>("[data-globe-canvas]");
  const fallback = globe?.querySelector<HTMLElement>("[data-globe-fallback]");
  const image = fallback?.querySelector("img");
  if (!globe || !canvas || !fallback || !image) return;

  try {
    await image.decode();
  } catch {
    return;
  }

  const draw = createRenderer(canvas, image);
  if (!draw) return;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const fullTurn = Math.PI * 2;
  const idleSpeed = 0.15;
  const maxFlickSpeed = 5;
  const slowdown = 1.55;
  let idleVelocity = idleSpeed;
  let longitude = 0.26;
  let spinVelocity = idleSpeed;
  let pointerId: number | null = null;
  let pointerX = 0;
  let lastMove = 0;
  let dragVelocity = 0;
  let needsPaint = false;
  let visible = false;
  let lost = false;
  let raf = 0;
  let lastFrame = 0;
  let size = 1;

  function paint() {
    longitude %= fullTurn;
    draw!(longitude, size);
    needsPaint = false;
  }

  function frame(now: number) {
    raf = 0;
    if (pointerId === null && !motion.matches) {
      const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;
      const decay = Math.exp(-slowdown * dt);
      const excess = spinVelocity - idleVelocity;
      longitude += idleVelocity * dt + excess * (1 - decay) / slowdown;
      spinVelocity = idleVelocity + excess * decay;
      needsPaint = true;
    }
    if (needsPaint) paint();
    lastFrame = now;
    syncAnimation();
  }

  function syncAnimation() {
    const active = visible && !document.hidden && !lost
      && (needsPaint || (pointerId === null && !motion.matches));
    if (active && !raf) {
      raf = requestAnimationFrame(frame);
    } else if (!active) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastFrame = 0;
    }
  }

  new ResizeObserver(([entry]) => {
    if (lost) return;
    size = Math.max(1, Math.min(640, Math.round(entry.contentRect.width * Math.min(devicePixelRatio, 1.5))));
    paint();
    canvas.hidden = false;
    fallback.hidden = true;
    globe.dataset.ready = "";
  }).observe(globe);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncAnimation();
  }).observe(globe);
  document.addEventListener("visibilitychange", syncAnimation);
  motion.addEventListener("change", () => {
    spinVelocity = idleVelocity;
    syncAnimation();
  });

  canvas.addEventListener("webglcontextlost", () => {
    lost = true;
    canvas.hidden = true;
    fallback.hidden = false;
    delete globe.dataset.ready;
    delete globe.dataset.dragging;
    syncAnimation();
  });

  globe.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || lost) return;
    pointerId = event.pointerId;
    pointerX = event.clientX;
    lastMove = event.timeStamp;
    dragVelocity = 0;
    globe.setPointerCapture(event.pointerId);
    globe.dataset.dragging = "";
    syncAnimation();
  });

  globe.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointerId || lost) return;
    const delta = (pointerX - event.clientX) * Math.PI / globe.clientWidth;
    const dt = Math.max((event.timeStamp - lastMove) / 1000, 0.001);
    longitude += delta;
    const sample = Math.max(-maxFlickSpeed, Math.min(maxFlickSpeed, delta / dt));
    dragVelocity += (sample - dragVelocity) * (1 - Math.exp(-dt / 0.04));
    pointerX = event.clientX;
    lastMove = event.timeStamp;
    needsPaint = true;
    syncAnimation();
  });

  function finishDrag(event: PointerEvent) {
    if (event.pointerId !== pointerId) return;
    const releaseDelay = Math.max(0, event.timeStamp - lastMove);
    const flick = event.type === "pointerup" && releaseDelay < 140 && !motion.matches
      ? dragVelocity * Math.exp(-releaseDelay / 70)
      : 0;
    if (Math.abs(flick) > idleSpeed) idleVelocity = Math.sign(flick) * idleSpeed;
    spinVelocity = Math.abs(flick) > idleSpeed ? flick : idleVelocity;
    pointerId = null;
    delete globe!.dataset.dragging;
    syncAnimation();
  }

  globe.addEventListener("pointerup", finishDrag);
  globe.addEventListener("pointercancel", finishDrag);
  globe.addEventListener("lostpointercapture", finishDrag);
}

void initGlobe();
