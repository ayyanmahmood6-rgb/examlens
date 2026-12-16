"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import FivePetalAsterisk from "@/components/landing/FivePetalAsterisk";
import WebGLHand from "@/components/landing/WebGLHand";
import HeroAnalyticsCards from "@/components/landing/HeroAnalyticsCards";

const CIRCUIT_PATHS = [
  "M 0 262 L 124 262 Q 140 262 140 278 L 140 428 Q 140 444 156 444 L 296 444",
  "M 0 318 L 280 318 Q 296 318 296 334 L 296 860",
  "M 0 500 L 70 500 Q 86 500 86 484 L 86 468 Q 86 452 102 452 L 1136 452",
  "M 0 556 L 98 556 Q 114 556 114 540 L 114 526 Q 114 510 130 510 L 1284 510 Q 1300 510 1300 526 L 1300 548 Q 1300 564 1316 564 L 1432 564",
  "M 0 618 L 120 618",
  "M 140 606 L 140 572 Q 140 556 156 556 L 1264 556 Q 1280 556 1280 572 L 1280 606 Q 1280 622 1296 622 L 1432 622",
  "M 1432 262 L 1306 262 Q 1290 262 1290 278 L 1290 428 Q 1290 444 1274 444 L 1136 444",
  "M 1432 318 L 1152 318 Q 1136 318 1136 334 L 1136 860",
  "M 1340 452 L 1340 484 Q 1340 500 1356 500 L 1432 500",
];

const PULSE_TRACES = [
  { d: CIRCUIT_PATHS[1], dur: "7s", delay: "-1.4s" },
  { d: CIRCUIT_PATHS[2], dur: "8s", delay: "-3.6s" },
  { d: CIRCUIT_PATHS[3], dur: "9s", delay: "-5.2s" },
  { d: CIRCUIT_PATHS[5], dur: "11s", delay: "-7.8s" },
];

const MICRO_CHIPS = [
  { w: 2.7, h: 2.7, left: "calc(50% - 64 * var(--u))", top: "calc(30.5 * var(--u))", cols: 3, rows: 3, circle: false },
  { w: 2.2, h: 4.2, left: "calc(50% - 61.4 * var(--u))", top: "calc(43.2 * var(--u))", cols: 2, rows: 4, circle: false },
  { w: 5.2, h: 2.3, left: "calc(50% - 34.2 * var(--u))", top: "calc(44.1 * var(--u))", cols: 5, rows: 2, circle: false },
  { w: 4.6, h: 2.3, left: "calc(50% + 29 * var(--u))", top: "calc(44.1 * var(--u))", cols: 4, rows: 2, circle: false },
  { w: 5.6, h: 2.3, left: "calc(50% + 57 * var(--u))", top: "calc(44.1 * var(--u))", cols: 5, rows: 2, circle: false },
  { w: 5.2, h: 2.5, left: "calc(50% - 62.5 * var(--u))", top: "calc(60.6 * var(--u))", cols: 5, rows: 2, circle: false },
  { w: 2.7, h: 2.7, left: "calc(50% + 60.4 * var(--u))", top: "calc(30.5 * var(--u))", cols: 2, rows: 2, circle: true },
  { w: 3.2, h: 3.2, left: "calc(50% + 57.4 * var(--u))", top: "calc(60.6 * var(--u))", cols: 3, rows: 3, circle: false },
];

const MENU_ITEMS = [
  { label: "Features", num: "01", href: "#about" },
  { label: "Analytics", num: "02", href: "#analytics" },
  { label: "Practice", num: "03", href: "#stats" },
  { label: "Dashboard", num: "04", href: "/dashboard" },
];

export default function HeroSection() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const heroRef = useRef(null);
  const wireRef = useRef(null);
  const chipsRef = useRef(null);
  const asteriskRef = useRef(null);
  const headlineRef = useRef(null);
  const infoRef = useRef(null);
  const handRef = useRef(null);
  const cardsRef = useRef(null);
  const navWrapRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (navWrapRef.current && !navWrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("pointerdown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("pointerdown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  // Single requestAnimationFrame loop driving all hero parallax, 3D tilts, cards, and WebGL hand
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hasMoved = false;
    let lastMoveTs = 0;
    let pointerInside = false;

    let rawPx = 0; // -0.5..0.5
    let rawPy = 0;
    let curPx = 0;
    let curPy = 0;

    let handX = 0.5; // 0..1
    let handY = 0.5;

    const onPointerMove = (e) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      rawPx = Math.max(-0.5, Math.min(0.5, e.clientX / vw - 0.5));
      rawPy = Math.max(-0.5, Math.min(0.5, e.clientY / vh - 0.5));
      hasMoved = true;
      pointerInside = true;
      lastMoveTs = performance.now();
    };

    const onPointerLeave = () => {
      pointerInside = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave, {
      passive: true,
    });

    const setParallax = (el, depth, px, py) => {
      if (!el) return;
      const tx = -px * depth * 1.6;
      const ty = -py * depth * 1.2;
      el.style.transform = `translate3d(calc(${tx.toFixed(3)} * var(--u)), calc(${ty.toFixed(3)} * var(--u)), 0)`;
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const isActive = hasMoved && pointerInside && now - lastMoveTs < 4000;
      const tSec = now / 1000;

      let targetHx = 0.5 + 0.34 * Math.sin(tSec * 0.7);
      let targetHy = 0.5 + 0.2 * Math.sin(tSec * 0.45);
      let targetPx = targetHx - 0.5;
      let targetPy = targetHy - 0.5;

      if (isActive) {
        targetPx = rawPx;
        targetPy = rawPy;
        targetHx = rawPx + 0.5;
        targetHy = rawPy + 0.5;
      }

      if (reducedMotion) {
        curPx = 0;
        curPy = 0;
        handX = 0.5;
        handY = 0.5;
      } else {
        const rate = isActive ? 7 : 2.2;
        const alpha = 1 - Math.exp(-rate * dt);
        curPx += (targetPx - curPx) * alpha;
        curPy += (targetPy - curPy) * alpha;

        const handAlpha = 1 - Math.exp(-9 * dt);
        handX += (targetHx - handX) * handAlpha;
        handY += (targetHy - handY) * handAlpha;
      }

      const isDesktop = window.innerWidth >= 760;

      if (!reducedMotion && isDesktop) {
        setParallax(wireRef.current, -0.35, curPx, curPy);
        setParallax(chipsRef.current, 0.7, curPx, curPy);
        setParallax(headlineRef.current, 0.25, curPx, curPy);
        setParallax(infoRef.current, 0.45, curPx, curPy);

        if (asteriskRef.current) {
          const ax = -curPx * 1.9 * 1.6;
          const ay = -curPy * 1.9 * 1.2;
          const rotY = curPx * 34; // ±17°
          const rotX = -curPy * 30; // ±15°
          asteriskRef.current.style.transform = `translate3d(calc(${ax.toFixed(3)} * var(--u)), calc(${ay.toFixed(3)} * var(--u)), calc(2 * var(--u))) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
        }
      }

      // Drive WebGL hand (texture frame scrub + subtle wrapper shift/tilt)
      if (handRef.current) {
        handRef.current.update(handX, handY, reducedMotion);
      }

      // Drive 3D Analytics Cards using smoothed viewport client coords
      if (cardsRef.current) {
        const smoothClientX = (curPx + 0.5) * (window.innerWidth || 1432);
        const smoothClientY = (curPy + 0.5) * (window.innerHeight || 860);
        cardsRef.current.update(smoothClientX, smoothClientY, reducedMotion);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [reducedMotion]);

  return (
    <section ref={heroRef} className="el-hero" aria-label="ExamLens Hero">
      {/* Layer 1: Circuit Wire Layer (depth -0.35) */}
      <div ref={wireRef} className="el-wire-layer" aria-hidden="true">
        <svg
          className="el-wire-svg"
          viewBox="0 0 1432 860"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          {CIRCUIT_PATHS.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="#cfcabb"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {PULSE_TRACES.map((pulse, i) => (
            <path
              key={`pulse-${i}`}
              d={pulse.d}
              className="el-wire-pulse"
              style={{
                "--dur": pulse.dur,
                "--delay": pulse.delay,
              }}
            />
          ))}
        </svg>
      </div>

      {/* Layer 2: Micro-Chip Layer (depth 0.7) */}
      <div ref={chipsRef} className="el-chips-layer" aria-hidden="true">
        {MICRO_CHIPS.map((chip, idx) => (
          <div
            key={idx}
            className={`el-chip ${chip.circle ? "el-chip-circle" : ""}`}
            style={{
              width: `calc(${chip.w} * var(--u))`,
              height: `calc(${chip.h} * var(--u))`,
              left: chip.left,
              top: chip.top,
            }}
          >
            <div
              className="el-dot-grid"
              style={{
                gridTemplateColumns: `repeat(${chip.cols}, 1fr)`,
              }}
            >
              {Array.from({ length: chip.cols * chip.rows }).map((_, dotIdx) => (
                <span key={dotIdx} className="el-dot" />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Layer 3: 3D Asterisk Node (depth 1.9) */}
      <div ref={asteriskRef} className="el-asterisk-node" aria-hidden="true">
        <FivePetalAsterisk className="el-asterisk-node-icon" color="#1b1613" />
      </div>

      {/* Layer 4: Top Navigation */}
      <header className="el-nav">
        <div ref={navWrapRef} className="el-nav-left-wrap">
          <div className="el-nav-left">
            <Link href="/" className="el-brand-link">
              <span className="el-brand-tile">
                <FivePetalAsterisk
                  style={{ width: "62%", height: "62%" }}
                  color="#ffffff"
                />
              </span>
              <span className="el-brand-wordmark">examlens.</span>
            </Link>

            <button
              type="button"
              className="el-menu-toggle"
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span className="el-menu-line el-menu-line-top" />
              <span className="el-menu-line el-menu-line-bottom" />
            </button>
          </div>

          <nav
            className={`el-dropdown ${menuOpen ? "is-open" : ""}`}
            aria-label="Hero quick links"
          >
            {MENU_ITEMS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="el-dropdown-link"
                onClick={() => setMenuOpen(false)}
              >
                <span>{item.label}</span>
                <span className="el-dropdown-num el-mono">{item.num}</span>
              </Link>
            ))}
          </nav>
        </div>

        <div className="el-nav-right">
          <Link href="/login" className="el-btn-square el-btn-nav el-btn-maroon">
            Log in
          </Link>
          <Link href="/register" className="el-btn-square el-btn-nav el-btn-white">
            Sign up
          </Link>
        </div>
      </header>

      {/* Layer 5: Headline Block (depth 0.25) */}
      <div className="el-headline-wrap">
        <div ref={headlineRef} className="el-headline-inner">
          <div className="el-powered-by">
            <span>Powered by</span>
            <span className="el-orange-tile" aria-hidden="true">
              A
            </span>
            <span>Gemini AI</span>
          </div>

          <h1 className="el-h1">
            <span className="el-h1-line">
              <span className="el-word-mask">
                <span className="el-word-slide" style={{ "--wdelay": "0s" }}>
                  Smarter
                </span>
              </span>{" "}
              <span className="el-word-mask">
                <span
                  className="el-word-slide el-h1-taupe"
                  style={{ "--wdelay": "0.08s" }}
                >
                  Exam
                </span>
              </span>
            </span>
            <span className="el-h1-line">
              <span className="el-word-mask">
                <span className="el-word-slide" style={{ "--wdelay": "0.16s" }}>
                  Preparation
                </span>
              </span>
            </span>
          </h1>

          <p className="el-subcopy">
            Turn past university exam papers into high-yield topic analytics and
            targeted AI practice quizzes.
          </p>

          <div className="el-cta-row">
            <Link
              href="/register"
              className="el-btn-square el-btn-cta el-btn-maroon"
            >
              Get started
            </Link>
            <Link
              href="/dashboard"
              className="el-btn-square el-btn-cta el-btn-white"
            >
              Open dashboard
            </Link>
          </div>
        </div>
      </div>

      {/* Layer 6: 3D Interactive WebGL Hand */}
      <WebGLHand ref={handRef} reducedMotion={reducedMotion} />

      {/* Layer 7: Info Block (bottom-left, depth 0.45) */}
      <div ref={infoRef} className="el-info-block">
        <span className="el-info-tag el-mono">✻ /Info/</span>
        <p className="el-info-para">
          ExamLens helps university students decode past papers, uncover
          high-weightage{" "}
          <span className="el-info-dimmed">
            syllabus topics, and master weak areas with intelligent AI-generated
            quizzes.
          </span>
        </p>
      </div>

      {/* Layer 8: 3D Analytics Cards (bottom-right, z-index above hand) */}
      <HeroAnalyticsCards ref={cardsRef} />
    </section>
  );
}
