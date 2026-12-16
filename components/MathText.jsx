"use client";

import React, { useMemo } from "react";
import { InlineMath, BlockMath } from "react-katex";

const MATH_TOKEN_REGEX =
  /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\\begin\{[a-zA-Z*]+\}[\s\S]+?\\end\{[a-zA-Z*]+\}|\$(?:\\.|[^$\\])+\$)/g;

const BARE_LATEX_REGEX =
  /(\\(?:int|iint|iiint|oint|sum|prod|lim|frac|sqrt|varphi|phi|theta|alpha|beta|gamma|delta|epsilon|lambda|mu|pi|sigma|omega|infty|partial|nabla|cdot|times|leq|geq|neq|approx|equiv|to|rightarrow|Rightarrow|sin|cos|tan|log|ln|exp|vec|hat|bar|overline|left|right)(?:\s*(?:_\{[^}]*\}|\^\{[^}]*\}|_[^\s,.]|(\^[^\s,.])|\{[^}]*\}))*)/g;

function renderProseWithBareLatex(segment, keyPrefix) {
  if (!segment || !segment.includes("\\")) {
    return segment;
  }

  const parts = segment.split(BARE_LATEX_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith("\\")) {
      return (
        <InlineMath
          key={`${keyPrefix}-b-${idx}`}
          math={part}
          renderError={() => <span>{part}</span>}
        />
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

export default function MathText({ text, className = "" }) {
  const nodes = useMemo(() => {
    const input = String(text ?? "");
    if (!input) return null;

    const segments = input.split(MATH_TOKEN_REGEX);
    return segments.map((seg, idx) => {
      if (!seg) return null;

      // Display math: $$...$$
      if (seg.startsWith("$$") && seg.endsWith("$$") && seg.length > 4) {
        const expr = seg.slice(2, -2).trim();
        return (
          <span key={idx} className="my-2 block overflow-x-auto">
            <BlockMath math={expr} renderError={() => <code>{seg}</code>} />
          </span>
        );
      }

      // Display math: \[...\]
      if (seg.startsWith("\\[") && seg.endsWith("\\]") && seg.length > 4) {
        const expr = seg.slice(2, -2).trim();
        return (
          <span key={idx} className="my-2 block overflow-x-auto">
            <BlockMath math={expr} renderError={() => <code>{seg}</code>} />
          </span>
        );
      }

      // Bare LaTeX environment: \begin{cases}...\end{cases}
      if (seg.startsWith("\\begin{")) {
        return (
          <span key={idx} className="my-2 block overflow-x-auto">
            <BlockMath math={seg.trim()} renderError={() => <code>{seg}</code>} />
          </span>
        );
      }

      // Inline math: \(...\)
      if (seg.startsWith("\\(") && seg.endsWith("\\)") && seg.length > 4) {
        const expr = seg.slice(2, -2).trim();
        return (
          <InlineMath
            key={idx}
            math={expr}
            renderError={() => <span>{seg}</span>}
          />
        );
      }

      // Inline math: $...$
      if (seg.startsWith("$") && seg.endsWith("$") && seg.length > 2) {
        const expr = seg.slice(1, -1).trim();
        // Avoid parsing currency amounts like "$50" if no letters/math operators
        if (/^\d+(?:[.,]\d+)?$/.test(expr)) {
          return <React.Fragment key={idx}>{seg}</React.Fragment>;
        }
        return (
          <InlineMath
            key={idx}
            math={expr}
            renderError={() => <span>{seg}</span>}
          />
        );
      }

      return (
        <React.Fragment key={idx}>
          {renderProseWithBareLatex(seg, String(idx))}
        </React.Fragment>
      );
    });
  }, [text]);

  return <span className={className}>{nodes}</span>;
}
