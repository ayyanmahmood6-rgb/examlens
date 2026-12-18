import React from "react";
import "@/components/landing/landing.css";
import HeroSection from "@/components/landing/HeroSection";
import AboutSection from "@/components/landing/AboutSection";

export default function LandingPage() {
  return (
    <main className="examlens-landing-root">
      <HeroSection />
      <AboutSection />
    </main>
  );
}
