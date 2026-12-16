"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";

export default function PwaInstallButton({ variant = "sidebar" }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (window.__examlensInstallPrompt) {
      setDeferredPrompt(window.__examlensInstallPrompt);
    }

    const onReady = () => {
      if (window.__examlensInstallPrompt) {
        setDeferredPrompt(window.__examlensInstallPrompt);
      }
    };

    const onBeforeInstall = (event) => {
      event.preventDefault();
      window.__examlensInstallPrompt = event;
      setDeferredPrompt(event);
    };

    const onDone = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("examlens-install-ready", onReady);
    window.addEventListener("examlens-install-done", onDone);
    window.addEventListener("appinstalled", onDone);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("examlens-install-ready", onReady);
      window.removeEventListener("examlens-install-done", onDone);
      window.removeEventListener("appinstalled", onDone);
    };
  }, []);

  if (!deferredPrompt) return null;

  async function handleInstall() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        window.__examlensInstallPrompt = null;
        setDeferredPrompt(null);
      }
    } catch {
      // Ignore prompt errors
    } finally {
      setInstalling(false);
    }
  }

  if (variant === "landing") {
    return (
      <button
        type="button"
        onClick={handleInstall}
        disabled={installing}
        className="el-btn-square el-btn-nav"
        style={{
          background: "rgba(27, 22, 19, 0.1)",
          color: "#1b1613",
          border: "1px solid rgba(27, 22, 19, 0.22)",
          gap: "calc(0.45 * var(--u))",
          cursor: "pointer",
        }}
        title="Install ExamLens AI app"
      >
        <Download
          style={{
            width: "calc(1.25 * var(--u))",
            height: "calc(1.25 * var(--u))",
          }}
        />
        <span>{installing ? "Installing..." : "Install App"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleInstall}
      disabled={installing}
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E2DFFF] bg-[#EEF2FF] px-3 py-2 text-xs font-semibold text-[#4F46E5] transition-colors hover:bg-[#E2DFFF] disabled:opacity-60"
    >
      <Download className="h-3.5 w-3.5" />
      <span>{installing ? "Installing..." : "Install App"}</span>
    </button>
  );
}
