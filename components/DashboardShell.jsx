"use client";

import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { UserProvider } from "@/components/UserContext";

export default function DashboardShell({ initialUser, children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <UserProvider initialUser={initialUser}>
      <div className="min-h-screen bg-[#F8FAFC]">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />
        <div className="lg:pl-64 flex min-h-screen flex-col">
          <Navbar onOpenMenu={() => setMobileMenuOpen(true)} />
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </UserProvider>
  );
}
