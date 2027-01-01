import { useEffect, useRef } from "react";

/**
 * Real-time GPU-accelerated WebGL GLSL Fragment Shader backdrop.
 * Zero external libraries — pure WebGL with:
 *   - Domain-warped FBM liquid plasma / aurora / ink / fluid flow
 *   - Smooth uniform color & speed morphing when switching games
 *   - Live cursor gravity distortion + velocity swirl
 *   - Click shockwave ring distortion directly inside the shader
 *   - Scroll-linked vertical drift
 */
const SHADER_PRESETS = {
  genshin: {
    cA: [0.03, 0.05, 0.14],
    cB: [0.94, 0.76, 0.42],
    cC: [0.32, 0.88, 0.80],
    cD: [0.28, 0.24, 0.68],
    speed: 0.22,
    warp: 2.3,
    mode: 0.0, // aurora / nebula
  },
  wuwa: {
    cA: [0.01, 0.04, 0.08],
    cB: [0.10, 0.84, 0.96],
    cC: [0.46, 0.42, 0.98],
    cD: [0.04, 0.26, 0.40],
    speed: 0.34,
    warp: 3.1,
    mode: 1.0, // contour plasma waves
  },
  nte: {
    cA: [0.05, 0.02, 0.09],
    cB: [0.98, 0.24, 0.46],
    cC: [0.10, 0.86, 0.96],
    cD: [0.58, 0.18, 0.86],
    speed: 0.38,
    warp: 2.8,
    mode: 2.0, // neon rain reflections
  },
  wwm: {
    cA: [0.07, 0.05, 0.04],
    cB: [0.88, 0.66, 0.38],
    cC: [0.82, 0.22, 0.18],
    cD: [0.20, 0.15, 0.11],
    speed: 0.18,
    warp: 3.4,
    mode: 3.0, // sumi-e ink wash
  },
  "silver-palace": {
    cA: [0.06, 0.03, 0.05],
    cB: [0.88, 0.68, 0.38],
    cC: [0.55, 0.16, 0.22],
    cD: [0.76, 0.80, 0.86],
    speed: 0.20,
    warp: 2.5,
    mode: 0.0,
  },
  ananta: {
    cA: [0.05, 0.03, 0.11],
    cB: [0.72, 0.34, 0.98],
    cC: [0.98, 0.42, 0.56],
    cD: [0.22, 0.72, 0.98],
    speed: 0.42,
    warp: 2.9,
    mode: 1.0,
  },
  dna: {
    cA: [0.05, 0.02, 0.06],
    cB: [0.90, 0.16, 0.32],
    cC: [0.56, 0.20, 0.84],
    cD: [0.24, 0.06, 0.12],
    speed: 0.28,
    warp: 3.2,
    mode: 3.0,
  },
};

const VERT_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_click;
uniform float u_clickAge;
uniform float u_scroll;
uniform vec3 u_cA;
uniform vec3 u_cB;
uniform vec3 u_cC;
uniform vec3 u_cD;
uniform float u_warp;
uniform float u_mode;

// Compact hash & smooth 2D value noise
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 p = (uv - 0.5) * aspect * 2.0;

  // Scroll parallax drift
  p.y -= u_scroll * 0.42;

  // Real-time cursor lens warp
  vec2 m = (u_mouse - 0.5) * aspect * 2.0;
  m.y -= u_scroll * 0.42;
  vec2 toM = p - m;
  float dM = length(toM);
  float mousePull = exp(-dM * 2.2);
  p -= normalize(toM + 0.0001) * mousePull * 0.22;

  // Click shockwave distortion ring
  vec2 ck = (u_click - 0.5) * aspect * 2.0;
  ck.y -= u_scroll * 0.42;
  float dC = length(p - ck);
  float ringRadius = u_clickAge * 1.4;
  float shock = exp(-pow((dC - ringRadius) * 8.5, 2.0)) * exp(-u_clickAge * 1.8);
  p += normalize(p - ck + 0.0001) * shock * 0.14;

  // Domain-warped FBM flow (classic Awwwards liquid shader)
  float t = u_time;
  vec2 q = vec2(
    fbm(p * 1.15 + vec2(0.0, t * 0.25)),
    fbm(p * 1.15 + vec2(5.2, -t * 0.20))
  );
  vec2 r = vec2(
    fbm(p + u_warp * q + vec2(1.7 + t * 0.15, 9.2)),
    fbm(p + u_warp * q + vec2(8.3, 2.8 - t * 0.14))
  );

  float f = fbm(p + u_warp * r * 0.72);

  // Per-game shader sculpting
  vec3 col = mix(u_cA, u_cD, clamp(f * f * 1.45, 0.0, 1.0));
  col = mix(col, u_cB, clamp(length(q) * 0.62 - 0.22, 0.0, 1.0));
  col = mix(col, u_cC, clamp(smoothstep(0.45, 0.92, r.x) * 0.85, 0.0, 1.0));

  // Mode 1: luminous topographic contour ridges (WuWa / Ananta)
  if (u_mode > 0.5 && u_mode < 1.5) {
    float contour = abs(fract(f * 7.0 + t * 0.12) - 0.5);
    float line = smoothstep(0.075, 0.015, contour);
    col += mix(u_cB, u_cC, r.y) * line * 0.42;
  }

  // Mode 2: wet vertical neon streak reflections (NTE)
  if (u_mode > 1.5 && u_mode < 2.5) {
    float streaks = smoothstep(0.62, 0.98, fbm(vec2(p.x * 3.8, p.y * 0.35 + t * 0.55)));
    col += mix(u_cB, u_cC, smoothstep(-1.0, 1.0, sin(p.x * 2.5 + t))) * streaks * 0.48;
  }

  // Mode 3: crisp ink edge wash & warm bloom (WWM / DNA)
  if (u_mode > 2.5) {
    float ridge = smoothstep(0.42, 0.54, f) * (1.0 - smoothstep(0.54, 0.68, f));
    col += u_cC * ridge * 0.46;
  }

  // Cursor bloom & shockwave flash
  col += mix(u_cB, u_cC, 0.5) * mousePull * 0.30;
  col += vec3(1.0, 0.97, 0.90) * shock * 0.32;

  // Soft edge vignette so UI foreground stays razor-readable
  float vig = 1.0 - smoothstep(0.55, 1.55, length(uv - 0.5) * 1.45);
  col *= mix(0.42, 0.92, vig);

  // Darken gently so UI foreground stays razor-readable while keeping vivid color!
  col *= 0.92;

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function ShaderBackdrop({ themeId, motionEnabled = true }) {
  const canvasRef = useRef(null);
  const targetRef = useRef(SHADER_PRESETS[themeId] || SHADER_PRESETS.genshin);
  const motionRef = useRef(motionEnabled);

  useEffect(() => {
    targetRef.current = SHADER_PRESETS[themeId] || SHADER_PRESETS.genshin;
  }, [themeId]);

  useEffect(() => {
    motionRef.current = motionEnabled;
  }, [motionEnabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "high-performance" });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const loc = {
      res: gl.getUniformLocation(program, "u_res"),
      time: gl.getUniformLocation(program, "u_time"),
      mouse: gl.getUniformLocation(program, "u_mouse"),
      click: gl.getUniformLocation(program, "u_click"),
      clickAge: gl.getUniformLocation(program, "u_clickAge"),
      scroll: gl.getUniformLocation(program, "u_scroll"),
      cA: gl.getUniformLocation(program, "u_cA"),
      cB: gl.getUniformLocation(program, "u_cB"),
      cC: gl.getUniformLocation(program, "u_cC"),
      cD: gl.getUniformLocation(program, "u_cD"),
      warp: gl.getUniformLocation(program, "u_warp"),
      mode: gl.getUniformLocation(program, "u_mode"),
    };

    const resize = () => {
      // Slightly capped render scale keeps shader silky smooth at 60–120fps
      const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const click = { x: 0.5, y: 0.5, age: 10.0 };
    let scrollNorm = 0;

    const onMove = (e) => {
      mouse.tx = e.clientX / Math.max(window.innerWidth, 1);
      mouse.ty = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    };
    const onClick = (e) => {
      click.x = e.clientX / Math.max(window.innerWidth, 1);
      click.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
      click.age = 0.0;
    };
    const onScroll = () => {
      const maxS = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      scrollNorm = window.scrollY / maxS;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("click", onClick, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    const lerp = (a, b, k) => a + (b - a) * k;
    const lerpVec = (cur, tgt, k) => {
      cur[0] = lerp(cur[0], tgt[0], k);
      cur[1] = lerp(cur[1], tgt[1], k);
      cur[2] = lerp(cur[2], tgt[2], k);
    };

    const initial = targetRef.current;
    const state = {
      cA: [...initial.cA],
      cB: [...initial.cB],
      cC: [...initial.cC],
      cD: [...initial.cD],
      speed: initial.speed,
      warp: initial.warp,
    };

    let simTime = 0;
    let lastNow = performance.now();
    let rafId = null;

    const render = (now) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      const tgt = targetRef.current;
      const k = 1 - Math.exp(-dt * 3.4);
      lerpVec(state.cA, tgt.cA, k);
      lerpVec(state.cB, tgt.cB, k);
      lerpVec(state.cC, tgt.cC, k);
      lerpVec(state.cD, tgt.cD, k);
      state.speed = lerp(state.speed, tgt.speed, k);
      state.warp = lerp(state.warp, tgt.warp, k);

      mouse.x = lerp(mouse.x, mouse.tx, 1 - Math.exp(-dt * 7));
      mouse.y = lerp(mouse.y, mouse.ty, 1 - Math.exp(-dt * 7));

      if (motionRef.current) {
        simTime += dt * state.speed * 1.45;
        click.age += dt;
      }

      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform1f(loc.time, simTime);
      gl.uniform2f(loc.mouse, mouse.x, mouse.y);
      gl.uniform2f(loc.click, click.x, click.y);
      gl.uniform1f(loc.clickAge, click.age);
      gl.uniform1f(loc.scroll, scrollNorm);
      gl.uniform3fv(loc.cA, state.cA);
      gl.uniform3fv(loc.cB, state.cB);
      gl.uniform3fv(loc.cC, state.cC);
      gl.uniform3fv(loc.cD, state.cD);
      gl.uniform1f(loc.warp, state.warp);
      gl.uniform1f(loc.mode, tgt.mode);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, []);

  return <canvas ref={canvasRef} className="shader-backdrop" aria-hidden="true" />;
}
