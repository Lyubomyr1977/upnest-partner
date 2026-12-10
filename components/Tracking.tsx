"use client";

import { useEffect } from "react";

const KEY = "upnest_attribution";

/** Saves first-touch UTM tags, landing page and referrer for this visit (sent with every lead). */
export function Tracking() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(KEY)) return;
      const u = new URL(window.location.href);
      const data = {
        utmSource: u.searchParams.get("utm_source") || "",
        utmMedium: u.searchParams.get("utm_medium") || "",
        utmCampaign: u.searchParams.get("utm_campaign") || "",
        landingPage: u.pathname + u.search,
        referrer: document.referrer && !document.referrer.startsWith(u.origin) ? document.referrer : "",
      };
      sessionStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage blocked: ignore */
    }
  }, []);
  return null;
}

export function readAttribution(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}
