"use client";

import { useEffect } from "react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

/**
 * Silently pings /health when a user opens the landing page or playground
 * so free-tier containers (Render / HF Spaces) wake up before the user submits.
 */
export function BackendWarmup() {
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE}/health`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    }).catch(() => {
      // Ignore background warmup failures silently
    });
    return () => controller.abort();
  }, []);

  return null;
}
