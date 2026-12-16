"use client";

import React, { forwardRef, useImperativeHandle, useRef } from "react";

const CARDS = [
  {
    id: "total-expenses",
    title: "Total Expenses",
    subtitle: "Feb 01, 2025 - Feb 05, 2025",
    kpi: "$ 678.23",
    percent: 76,
    badge: "10.5%",
    deltaLabel: "from last month",
    legendHeading: "All categories",
    items: [
      { label: "Dining & Drinks", value: "$603.19", color: "#efe6d8" },
      { label: "Charity & Donations", value: "$44.70", color: "#b98a55" },
      { label: "Uncategorized", value: "$30.00", color: "#8d8784" },
    ],
  },
  {
    id: "total-income",
    title: "Total Income",
    subtitle: "Feb 01, 2025 - Feb 05, 2025",
    kpi: "$ 15,000.00",
    percent: 68,
    badge: "9.5%",
    deltaLabel: "from last month",
    legendHeading: "All categories",
    items: [
      { label: "Salary & Wages", value: "$7,000.00", color: "#efe6d8" },
      { label: "Freelance Income", value: "$7,300.00", color: "#b98a55" },
      { label: "Uncategorized", value: "$700.00", color: "#8d8784" },
    ],
  },
];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function ClockIcon() {
  return (
    <svg width="60%" height="60%" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 5.2V8.2L10.2 9.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BarsIcon() {
  return (
    <svg width="58%" height="58%" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2.5" y="8.5" width="2.5" height="5" rx="0.6" fill="currentColor" />
      <rect x="6.75" y="5.5" width="2.5" height="8" rx="0.6" fill="currentColor" />
      <rect x="11" y="2.5" width="2.5" height="11" rx="0.6" fill="currentColor" />
    </svg>
  );
}

function DonutGauge({ percent }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - percent / 100);

  return (
    <svg
      viewBox="0 0 100 100"
      className="el-donut-svg"
      aria-label={`${percent}% ring chart`}
    >
      <circle
        cx="50"
        cy="50"
        r={radius}
        fill="none"
        stroke="#efe6d8"
        strokeWidth="11"
      />
      <circle
        cx="50"
        cy="50"
        r={radius}
        fill="none"
        stroke="#8d8784"
        strokeWidth="11"
        strokeLinecap="butt"
        className="el-donut-arc"
        style={{
          "--circ": `${circumference.toFixed(2)}`,
          "--target-offset": `${targetOffset.toFixed(2)}`,
        }}
      />
    </svg>
  );
}

const HeroAnalyticsCards = forwardRef(function HeroAnalyticsCards(_, ref) {
  const cardRefs = useRef([]);
  const glareRefs = useRef([]);

  useImperativeHandle(ref, () => ({
    update(smoothClientX, smoothClientY, reducedMotion) {
      if (reducedMotion || typeof window === "undefined") return;
      if (window.innerWidth < 760) {
        cardRefs.current.forEach((el) => {
          if (el) el.style.transform = "";
        });
        return;
      }

      const halfW = window.innerWidth * 0.5 || 1;
      const halfH = window.innerHeight * 0.5 || 1;

      cardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return;
        const rect = cardEl.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;

        const dx = clamp((smoothClientX - cx) / halfW, -1, 1);
        const dy = clamp((smoothClientY - cy) / halfH, -1, 1);

        const rotY = dx * 22;
        const rotX = -dy * 18;
        const tx = dx * 0.6;
        const ty = dy * 0.6;

        cardEl.style.transform = `translate3d(calc(${tx.toFixed(3)} * var(--u)), calc(${ty.toFixed(3)} * var(--u)), 0) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;

        const glareEl = glareRefs.current[idx];
        if (glareEl && rect.width > 0 && rect.height > 0) {
          const gx = clamp(((smoothClientX - rect.left) / rect.width) * 100, -10, 110);
          const gy = clamp(((smoothClientY - rect.top) / rect.height) * 100, -10, 110);
          glareEl.style.left = `${gx.toFixed(1)}%`;
          glareEl.style.top = `${gy.toFixed(1)}%`;
        }
      });
    },
  }));

  return (
    <div id="analytics" className="el-cards-dock">
      {CARDS.map((card, idx) => (
        <div key={card.id} className="el-card-stage">
          <article
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className="el-analytics-card"
          >
            <div
              ref={(el) => {
                glareRefs.current[idx] = el;
              }}
              className="el-card-glare"
              aria-hidden="true"
            />

            {/* Card Header */}
            <div className="el-card-header">
              <div className="el-card-header-left">
                <span className="el-card-icon-tile el-card-icon-cream">
                  <ClockIcon />
                </span>
                <span className="el-card-icon-tile el-card-icon-maroon">
                  <BarsIcon />
                </span>
                <div>
                  <div className="el-card-title">{card.title}</div>
                  <div className="el-card-sub">{card.subtitle}</div>
                </div>
              </div>
              <span className="el-card-pill">Total &#x2304;</span>
            </div>

            {/* Card Body */}
            <div className="el-card-body">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="el-card-kpi">{card.kpi}</div>
                <div className="el-card-delta-row">
                  <span className="el-card-badge el-mono">{card.badge}</span>
                  <span className="el-card-delta-label">{card.deltaLabel}</span>
                </div>

                <div className="el-card-legend">
                  <div className="el-card-legend-heading">
                    {card.legendHeading}
                  </div>
                  <div className="el-card-legend-list">
                    {card.items.map((item) => (
                      <div key={item.label} className="el-card-legend-item">
                        <span className="el-card-legend-name">
                          <span
                            className="el-legend-dot"
                            style={{ background: item.color }}
                          />
                          <span>{item.label}</span>
                        </span>
                        <span className="el-card-legend-val el-mono">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <DonutGauge percent={card.percent} />
            </div>
          </article>
        </div>
      ))}
    </div>
  );
});

export default HeroAnalyticsCards;
