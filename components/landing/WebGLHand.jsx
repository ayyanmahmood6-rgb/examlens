"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

const STILL_URL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261201_070316_b451f241-844e-4014-9990-8d306472fdfd.png&w=900&q=90";

const CANONICAL_STILL_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261201_070316_b451f241-844e-4014-9990-8d306472fdfd.png";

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

function isSourceReady(source) {
  if (!source) return false;
  if (typeof HTMLVideoElement !== "undefined" && source instanceof HTMLVideoElement) {
    return source.readyState >= 2 && source.videoWidth > 0 && source.videoHeight > 0;
  }
  if (typeof HTMLImageElement !== "undefined" && source instanceof HTMLImageElement) {
    return source.complete && source.naturalWidth > 0 && source.naturalHeight > 0;
  }
  return true;
}

function createTextureFromSource(gl, source) {
  if (!isSourceReady(source)) return { tex: null, securityError: false };
  const tex = gl.createTexture();
  if (!tex) return { tex: null, securityError: false };

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return { tex, securityError: false };
  } catch (err) {
    gl.deleteTexture(tex);
    const isSecurity =
      err?.name === "SecurityError" ||
      String(err?.message || "").toLowerCase().includes("tainted") ||
      String(err?.message || "").toLowerCase().includes("cross-origin");
    return { tex: null, securityError: isSecurity || true };
  }
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

const WebGLHand = forwardRef(function WebGLHand({ reducedMotion = false }, ref) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const hiddenVideoRef = useRef(null);

  // "webgl" | "fallback-video" | "fallback-img"
  const [renderMode, setRenderMode] = useState("webgl");
  const [webglReady, setWebglReady] = useState(false);

  const stateRef = useRef({
    gl: null,
    program: null,
    stillTex: null,
    frames: [],
    lastDrawnTex: null,
    videoDone: false,
    lastCaptureTime: -1,
    disposed: false,
    fallbackActive: false,
  });

  const drawTexture = (tex, force = false) => {
    const st = stateRef.current;
    const { gl, program } = st;
    if (!gl || !program || !tex || st.disposed) return;
    if (!force && st.lastDrawnTex === tex) return;

    gl.useProgram(program);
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
    const st = stateRef.current;

    const triggerFallback = () => {
      if (st.disposed || st.fallbackActive) return;
      st.fallbackActive = true;
      setRenderMode(reducedMotion ? "fallback-img" : "fallback-video");
    };

    if (!canvas) {
      triggerFallback();
      return;
    }

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });

    if (!gl) {
      triggerFallback();
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      triggerFallback();
      return;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      triggerFallback();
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

    st.gl = gl;
    st.program = program;
    st.disposed = false;
    st.fallbackActive = false;
    st.frames = [];
    st.stillTex = null;
    st.lastDrawnTex = null;
    st.videoDone = false;
    st.lastCaptureTime = -1;

    // 1. Load & render keyed still immediately (with CloudFront canonical retry & CORS fallback)
    const loadStillImage = (url, allowRetry) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (st.disposed || st.fallbackActive) return;
        const { tex, securityError } = createTextureFromSource(gl, img);
        if (securityError || !tex) {
          if (allowRetry) {
            loadStillImage(CANONICAL_STILL_URL, false);
          } else {
            triggerFallback();
          }
          return;
        }
        st.stillTex = tex;
        setWebglReady(true);
        if (st.frames.length === 0) {
          drawTexture(tex, true);
        }
      };
      img.onerror = () => {
        if (st.disposed || st.fallbackActive) return;
        if (allowRetry) {
          loadStillImage(CANONICAL_STILL_URL, false);
        } else {
          triggerFallback();
        }
      };
      img.src = url;
    };

    loadStillImage(STILL_URL, true);

    // 2. Capture mounted off-screen muted video frames (~0.068s interval, ~65 frames)
    let onFirstPointerDown = null;
    const video = hiddenVideoRef.current;

    const handleEnded = () => {
      st.videoDone = true;
      if (video) video.pause();
    };

    const handleVideoError = () => {
      st.videoDone = true;
      // Keep keyed still if WebGL still loaded; otherwise fall back
      if (!st.stillTex) {
        triggerFallback();
      }
    };

    const attemptPlay = () => {
      if (st.disposed || !video || st.videoDone || st.fallbackActive) return;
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

    if (!reducedMotion && video) {
      video.addEventListener("ended", handleEnded);
      video.addEventListener("error", handleVideoError);
      video.addEventListener("canplay", attemptPlay, { once: true });
      video.currentTime = 0;
      attemptPlay();
    }

    // Watchdog: if neither WebGL still nor video frames load within 4.5s, show fallback
    const watchdog = window.setTimeout(() => {
      if (!st.disposed && !st.stillTex && st.frames.length === 0) {
        triggerFallback();
      }
    }, 4500);

    return () => {
      window.clearTimeout(watchdog);
      st.disposed = true;
      if (onFirstPointerDown) {
        window.removeEventListener("pointerdown", onFirstPointerDown);
      }
      if (video) {
        video.removeEventListener("ended", handleEnded);
        video.removeEventListener("error", handleVideoError);
        video.pause();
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
      const { gl } = st;
      const video = hiddenVideoRef.current;

      // Capture video frames every ~0.068s while video is playing
      if (
        !st.fallbackActive &&
        !isReduced &&
        gl &&
        video &&
        !st.videoDone &&
        !video.paused &&
        !video.ended &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        st.frames.length < 72
      ) {
        const ct = video.currentTime;
        if (st.lastCaptureTime < 0 || ct - st.lastCaptureTime >= 0.068) {
          const { tex, securityError } = createTextureFromSource(gl, video);
          if (securityError) {
            st.videoDone = true;
            video.pause();
            if (!st.stillTex) {
              st.fallbackActive = true;
              setRenderMode(isReduced ? "fallback-img" : "fallback-video");
            }
          } else if (tex) {
            st.frames.push(tex);
            st.lastCaptureTime = ct;
            if (st.frames.length === 1) {
              setWebglReady(true);
            }
          }
        }
      }

      // Draw frame mapped from smoothed horizontal cursor (0..1)
      if (!st.fallbackActive) {
        if (isReduced) {
          if (st.stillTex) drawTexture(st.stillTex);
        } else if (st.frames.length >= 2) {
          const u = clamp(0.5 + (handX - 0.5) * 1.12, 0, 1);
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
      }

      // Apply 3D wrapper transform (shift ±0.8u X, ±0.4u Y, rotateX ±3.5°, rotateZ ±1.1°, plus rotateY in fallback)
      const wrapper = wrapperRef.current;
      if (wrapper && !isReduced) {
        const nx = clamp(handX - 0.5, -0.5, 0.5);
        const ny = clamp(handY - 0.5, -0.5, 0.5);
        const tx = nx * 1.6;
        const ty = ny * 0.8;
        const rx = -ny * 7.0;
        const ry = st.fallbackActive ? nx * 18.0 : 0;
        const rz = nx * 2.2;
        wrapper.style.transform = `translate3d(calc(${tx.toFixed(3)} * var(--u)), calc(${ty.toFixed(3)} * var(--u)), 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      }
    },
  }));

  return (
    <div ref={wrapperRef} className="el-hand-wrapper" aria-hidden="true">
      {/* Mounted hidden source video for reliable Safari/Chrome WebGL frame capture */}
      {!reducedMotion && renderMode === "webgl" && (
        <video
          ref={hiddenVideoRef}
          src={VIDEO_URL}
          crossOrigin="anonymous"
          muted
          playsInline
          preload="auto"
          className="el-hand-hidden-video"
        />
      )}

      {renderMode === "webgl" ? (
        <canvas
          ref={canvasRef}
          width={660}
          height={880}
          className="el-hand-canvas"
          style={{ opacity: webglReady ? 1 : 0, transition: "opacity 0.25s ease" }}
        />
      ) : renderMode === "fallback-video" ? (
        <video
          src={VIDEO_URL}
          poster={CANONICAL_STILL_URL}
          autoPlay
          muted
          loop
          playsInline
          onError={() => setRenderMode("fallback-img")}
          className="el-hand-fallback-media"
        />
      ) : (
        <img
          src={CANONICAL_STILL_URL}
          alt=""
          className="el-hand-fallback-media"
        />
      )}
    </div>
  );
});

export default WebGLHand;
