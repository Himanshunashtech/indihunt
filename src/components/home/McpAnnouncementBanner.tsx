"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Copy, Check, X } from "lucide-react";

const DISMISS_KEY = "indihunt_mcp_banner_dismissed";

export function McpAnnouncementBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") {
        setDismissed(true);
      }
    } catch {}
  }, []);

  if (dismissed) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText("https://mcp.indihunt.in");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };

  return (
    <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-orange-500/20 bg-orange-500/[0.06] dark:bg-orange-500/10 px-4 py-2.5 text-sm transition-all">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="inline-flex items-center rounded-md bg-orange-500/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#ff5733]">
          NEW
        </span>
        <span className="font-semibold text-foreground">IndiHunt MCP.</span>
        <span className="text-muted-foreground">
          Discover and research products from your AI tools.
        </span>
        <Link
          href="/mcp-server"
          prefetch={false}
          className="font-semibold text-foreground underline underline-offset-4 hover:text-[#ff5733] transition-colors whitespace-nowrap"
        >
          See more →
        </Link>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
        <button
          type="button"
          onClick={handleCopy}
          title="Copy MCP Server URL"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 font-mono text-xs text-foreground shadow-2xs hover:border-orange-500/40 transition-colors cursor-pointer"
        >
          <span>mcp.indihunt.in</span>
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-muted-foreground" />
          )}
        </button>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss MCP banner"
          className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
