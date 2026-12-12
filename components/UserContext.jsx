"use client";

import React, { createContext, useContext, useState, useCallback } from "react";

const UserContext = createContext(null);

export function UserProvider({ initialUser, children }) {
  const [user, setUser] = useState(initialUser);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data?.user) setUser(data.user);
      }
    } catch {
      // Ignore transient network error
    }
  }, []);

  const updateAiQuota = useCallback((aiQuota) => {
    if (!aiQuota) return;
    setUser((prev) =>
      prev
        ? {
            ...prev,
            dailyAiCount: aiQuota.used ?? prev.dailyAiCount,
            dailyAiLimit: aiQuota.limit ?? prev.dailyAiLimit,
            remainingAiCredits: aiQuota.remaining ?? prev.remainingAiCredits,
          }
        : prev
    );
  }, []);

  const updateUserProfile = useCallback((nextUser) => {
    if (!nextUser) return;
    setUser(nextUser);
  }, []);

  return (
    <UserContext.Provider
      value={{ user, refreshUser, updateAiQuota, updateUserProfile }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return ctx;
}
