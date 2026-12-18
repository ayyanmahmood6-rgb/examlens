"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import FivePetalAsterisk from "@/components/landing/FivePetalAsterisk";

const BEFORE_TILES = ["ExamLens"];
const AFTER_TILES =
  "helps students turn past papers into actionable insights, track topic frequency, and prepare faster with AI-powered quizzes and analytics.".split(
    " "
  );
const TOTAL_WORDS = BEFORE_TILES.length + AFTER_TILES.length;

const STATS = [
  { prefix: "", target: 500, suffix: "+", label: "Past Papers Analyzed" },
  { prefix: "", target: 85, suffix: "%", label: "Faster Topic Discovery" },
  { prefix: "", target: 10, suffix: "K+", label: "KaTeX Practice Questions" },
];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export default function AboutSection() {
  const statementRef = useRef(null);
  const statsRef = useRef(null);
  const bronzeRef = useRef(null);
  const streakRef = useRef(null);

  const [litCount, setLitCount] = useState(0);
  const [statValues, setStatValues] = useState([0, 0, 0]);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    if (mq.matches) {
      setLitCount(TOTAL_WORDS);
      setStatValues(STATS.map((s) => s.target));
    }
    const onChange = (e) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        setLitCount(TOTAL_WORDS);
        setStatValues(STATS.map((s) => s.target));
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Scroll-linked word colour reveal from #8b7b75 to #efe6d8 over 95vh to 20vh
  useEffect(() => {
    if (reducedMotion) {
      setLitCount(TOTAL_WORDS);
      return;
    }

    let rafId = 0;

    const updateReveal = () => {
      rafId = 0;
      const el = statementRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 860;
      const startTop = vh * 0.95;
      const endTop = vh * 0.2;
      const progress = clamp((startTop - rect.top) / (startTop - endTop), 0, 1);
      const count = Math.round(progress * TOTAL_WORDS);
      setLitCount((prev) => (prev === count ? prev : count));
    };

    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateReveal);
      }
    };

    updateReveal();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [reducedMotion]);

  // Stats count-up over 1.4s cubic ease-out when 40% visible
  useEffect(() => {
    if (reducedMotion) {
      setStatValues(STATS.map((s) => s.target));
      return;
    }

    const statsEl = statsRef.current;
    if (!statsEl) return;

    let started = false;
    let rafId = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !started) {
            started = true;
            observer.disconnect();
            const startTs = performance.now();
            const duration = 1400;

            const step = (now) => {
              const t = clamp((now - startTs) / duration, 0, 1);
              const eased = 1 - Math.pow(1 - t, 3);
              setStatValues(STATS.map((s) => Math.round(s.target * eased)));
              if (t < 1) {
                rafId = window.requestAnimationFrame(step);
              }
            };
            rafId = window.requestAnimationFrame(step);
          }
        }
      },
      { threshold: 0.4 }
    );

    observer.observe(statsEl);

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Bronze Panel diagonal light streak tracking cursor X (20%–80%)
  useEffect(() => {
    const panelEl = bronzeRef.current;
    const streakEl = streakRef.current;
    if (!panelEl || !streakEl || reducedMotion) return;

    let targetPct = 50;
    let currentPct = 50;
    let rafId = 0;

    const animate = () => {
      currentPct += (targetPct - currentPct) * 0.1;
      streakEl.style.left = `${currentPct.toFixed(2)}%`;
      if (Math.abs(targetPct - currentPct) > 0.05) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const onMove = (e) => {
      const rect = panelEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      targetPct = 20 + ratio * 60;
      if (!rafId) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <section id="about" className="el-about" aria-label="About ExamLens">
      {/* ABOUT EXAMLENS Pill */}
      <div className="el-about-pill">
        <FivePetalAsterisk
          style={{ width: "calc(1.25 * var(--u))", height: "calc(1.25 * var(--u))" }}
          color="#efe6d8"
        />
        <span>ABOUT EXAMLENS</span>
      </div>

      {/* Scroll-Driven Statement with Overlapping 3-Tile Icon */}
      <p ref={statementRef} className="el-about-statement">
        {BEFORE_TILES.map((word, idx) => (
          <React.Fragment key={`pre-${idx}`}>
            <span className={`el-reveal-word ${idx < litCount ? "is-lit" : ""}`}>
              {word}
            </span>{" "}
          </React.Fragment>
        ))}

        <span
          className="el-trio-tiles"
          aria-hidden="true"
          title="ExamLens AI"
        >
          <span className="el-trio-tile el-trio-tile-1">
            <FivePetalAsterisk
              style={{ width: "62%", height: "62%" }}
              color="#efe6d8"
            />
          </span>
          <span className="el-trio-tile el-trio-tile-2">
            <FivePetalAsterisk
              style={{ width: "62%", height: "62%" }}
              color="#efe6d8"
            />
          </span>
          <span className="el-trio-tile el-trio-tile-3">
            <FivePetalAsterisk
              style={{ width: "62%", height: "62%" }}
              color="#2e1816"
            />
          </span>
        </span>{" "}

        {AFTER_TILES.map((word, idx) => {
          const wordIdx = BEFORE_TILES.length + idx;
          return (
            <React.Fragment key={`post-${idx}`}>
              <span
                className={`el-reveal-word ${wordIdx < litCount ? "is-lit" : ""}`}
              >
                {word}
              </span>
              {idx < AFTER_TILES.length - 1 ? " " : ""}
            </React.Fragment>
          );
        })}
      </p>

      {/* 3-Column Counting Stats */}
      <div id="stats" ref={statsRef} className="el-stats-grid">
        {STATS.map((stat, idx) => (
          <div key={stat.label} className="el-stat-col">
            <div className="el-stat-num">
              {stat.prefix}
              {statValues[idx]}
              {stat.suffix}
            </div>
            <div className="el-stat-label">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Full-Width Metallic Bronze Panel */}
      <footer ref={bronzeRef} className="el-bronze-panel">
        <div ref={streakRef} className="el-bronze-streak" aria-hidden="true" />
        <div className="el-bronze-vignette" aria-hidden="true" />

        <div className="el-bronze-footer">
          <div className="el-bronze-brand">
            <FivePetalAsterisk
              style={{ width: "calc(1.6 * var(--u))", height: "calc(1.6 * var(--u))" }}
              color="#efe6d8"
            />
            <span>ExamLens AI</span>
          </div>

          <div className="el-bronze-links">
            <Link href="/login" className="el-bronze-link">
              Sign in
            </Link>
            <Link href="/register" className="el-bronze-link">
              Get started
            </Link>
            <Link href="/dashboard" className="el-bronze-link">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </section>
  );
}
