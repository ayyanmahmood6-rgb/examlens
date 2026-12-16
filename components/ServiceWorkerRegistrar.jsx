"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleBeforeInstall = (event) => {
      event.preventDefault();
      window.__examlensInstallPrompt = event;
      window.dispatchEvent(new Event("examlens-install-ready"));
    };

    const handleInstalled = () => {
      window.__examlensInstallPrompt = null;
      window.dispatchEvent(new Event("examlens-install-done"));
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore service worker registration errors in unsupported environments
      });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  return null;
}
