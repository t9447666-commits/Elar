"use client";

import { useEffect } from "react";
import { captureUtmFromUrl, reachYmGoal } from "@/lib/analytics/ym";

export default function AnalyticsTracker() {
  useEffect(() => {
    captureUtmFromUrl();

    function handleClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = (anchor.getAttribute("href") || "").trim();
      if (!href) return;

      if (href.startsWith("tel:")) {
        reachYmGoal("phone_click", { phone: href.slice(4) });
        return;
      }
      if (href.startsWith("mailto:")) {
        reachYmGoal("email_copy", { method: "mailto_click" });
        return;
      }
      if (
        href.includes("t.me/") ||
        href.includes("wa.me/") ||
        href.includes("max.ru/")
      ) {
        const channel = href.includes("t.me/")
          ? "telegram"
          : href.includes("wa.me/")
            ? "whatsapp"
            : "max";
        reachYmGoal("messenger_click", { channel });
      }
    }

    function handleCopy() {
      const selection = window.getSelection?.()?.toString?.() || "";
      if (selection.toLowerCase().includes("@elar.group")) {
        reachYmGoal("email_copy", { method: "clipboard_copy" });
      }
    }

    document.addEventListener("click", handleClick, { passive: true });
    document.addEventListener("copy", handleCopy, { passive: true });
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("copy", handleCopy);
    };
  }, []);

  return null;
}
