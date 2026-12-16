"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";

const STILL_URL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261201_070316_b451f241-844e-4014-9990-8d306472fdfd.png&w=900&q=90";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261201_070502_bacae70d-69f5-465a-a251-724e51cef5d2.mp4";

const VERTEX_SHADER = `
attribute vec2 a_pos;
attribute vec2 a_uv;
varying vec2 v_uv;
void main() {
  v_uv = a_uv;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D u_tex;
varying vec2 v_uv;
void main() {
  vec4 c = texture2D(u_tex, v_uv);
  float rb = max(c.r, c.b);
  float d = c.g - rb;
  float alpha = 1.0 - smoothstep(0.10, 0.38, d);
  float spill = smoothstep(0.05, 0.16, d);
  vec3 rgb = c.rgb;
  rgb.g = mix(rgb.g, min(rgb.g, 0.96 * rb), spill);
  gl_FragColor = vec4(rgb * alpha, alpha);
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

function createTextureFromSource(gl, source) {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  return tex;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

const WebGLHand = forwardRef(function WebGLHand({ reducedMotion = false }, ref) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);

  const stateRef = useRef({
    gl: null,
    program: null,
    stillTex: null,
    frames: [],
    lastDrawnTex: null,
    video: null,
    videoDone: false,
    lastCaptureTime: -1,
    disposed: false,
  });

  const drawTexture = (tex) => {
    const st = stateRef.current;
    const { gl } = st;
    if (!gl || !tex || st.disposed) return;
    if (st.lastDrawnTex === tex) return;

    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    st.lastDrawnTex = tex;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    gl.useProgram(program);

    const quad = new Float32Array([
      -1, -1, 0, 0,
       1, -1, 1, 0,
      -1,  1, 0, 1,
       1,  1, 1, 1,
    ]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(program, "a_pos");
    const aUv = gl.getAttribLocation(program, "a_uv");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);

    const uTex = gl.getUniformLocation(program, "u_tex");
    gl.uniform1i(uTex, 0);

    const st = stateRef.current;
    st.gl = gl;
    st.program = program;
    st.disposed = false;
    st.frames = [];
    st.stillTex = null;
    st.lastDrawnTex = null;
    st.videoDone = false;
    st.lastCaptureTime = -1;

    // 1. Load & render keyed still immediately
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (st.disposed) return;
      try {
        const tex = createTextureFromSource(gl, img);
        st.stillTex = tex;
        if (st.frames.length === 0) {
          drawTexture(tex);
        }
      } catch {
        // Ignore CORS/upload edge cases
      }
    };
    img.src = STILL_URL;

    // 2. Capture off-screen muted video frames (~0.068s interval, ~65 frames)
    let onFirstPointerDown = null;
    let video = null;

    if (!reducedMotion) {
      video = document.createElement("video");
      video.crossOrigin = "anonymous";
      video.muted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.src = VIDEO_URL;
      st.video = video;

      const handleEnded = () => {
        st.videoDone = true;
        if (video) {
          video.pause();
        }
      };
      video.addEventListener("ended", handleEnded);

      const attemptPlay = () => {
        if (st.disposed || !video || st.videoDone) return;
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            if (st.disposed || onFirstPointerDown) return;
            onFirstPointerDown = () => {
              onFirstPointerDown = null;
              attemptPlay();
            };
            window.addEventListener("pointerdown", onFirstPointerDown, {
              once: true,
              passive: true,
            });
          });
        }
      };

      video.addEventListener("canplay", attemptPlay, { once: true });
      attemptPlay();
    }

    return () => {
      st.disposed = true;
      if (onFirstPointerDown) {
        window.removeEventListener("pointerdown", onFirstPointerDown);
      }
      if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      if (st.stillTex) gl.deleteTexture(st.stillTex);
      for (const tex of st.frames) {
        gl.deleteTexture(tex);
      }
      st.frames = [];
      st.stillTex = null;
      st.lastDrawnTex = null;
      gl.deleteBuffer(buffer);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
    };
  }, [reducedMotion]);

  useImperativeHandle(ref, () => ({
    update(handX, handY, isReduced) {
      const st = stateRef.current;
      const { gl, video } = st;

      // Capture video frames every ~0.068s while video is playing
      if (
        !isReduced &&
        gl &&
        video &&
        !st.videoDone &&
        !video.paused &&
        !video.ended &&
        video.readyState >= 2 &&
        st.frames.length < 72
      ) {
        const ct = video.currentTime;
        if (st.lastCaptureTime < 0 || ct - st.lastCaptureTime >= 0.068) {
          try {
            const tex = createTextureFromSource(gl, video);
            if (tex) {
              st.frames.push(tex);
              st.lastCaptureTime = ct;
            }
          } catch {
            // Skip frame if video buffer not yet ready
          }
        }
      }

      // Draw frame mapped from smoothed horizontal cursor (0..1)
      if (isReduced) {
        if (st.stillTex) drawTexture(st.stillTex);
      } else if (st.frames.length >= 2) {
        // Over-drive 1.12x around centre and clamp to [0, 1]
        const u = clamp(0.5 + (handX - 0.5) * 1.12, 0, 1);
        // Piecewise-linear: 0 -> 0, 0.5 -> 0.36 (face-on), 1.0 -> 1.0
        const frac =
          u <= 0.5 ? (u / 0.5) * 0.36 : 0.36 + ((u - 0.5) / 0.5) * 0.64;
        const idx = clamp(
          Math.round(frac * (st.frames.length - 1)),
          0,
          st.frames.length - 1
        );
        drawTexture(st.frames[idx]);
      } else if (st.stillTex) {
        drawTexture(st.stillTex);
      }

      // Apply 3D wrapper transform: shift ±0.8u X, ±0.4u Y, rotateX ±3.5°, rotateZ ±1.1°
      const wrapper = wrapperRef.current;
      if (wrapper && !isReduced) {
        const nx = clamp(handX - 0.5, -0.5, 0.5);
        const ny = clamp(handY - 0.5, -0.5, 0.5);
        const tx = nx * 1.6;
        const ty = ny * 0.8;
        const rx = -ny * 7.0;
        const rz = nx * 2.2;
        wrapper.style.transform = `translate3d(calc(${tx.toFixed(3)} * var(--u)), calc(${ty.toFixed(3)} * var(--u)), 0) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      }
    },
  }));

  return (
    <div ref={wrapperRef} className="el-hand-wrapper" aria-hidden="true">
      <canvas
        ref={canvasRef}
        width={660}
        height={880}
        className="el-hand-canvas"
      />
    </div>
  );
});

export default WebGLHand;
