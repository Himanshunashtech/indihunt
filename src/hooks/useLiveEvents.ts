"use client";

import { useEffect, useRef } from "react";
import { LiveEventPayload } from "@/lib/sseBroadcaster";

export function useLiveEvents(onEvent?: (event: LiveEventPayload) => void) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    // SSE /t/live-events disabled on stateless Cloudflare Workers to prevent hung-stream exceptions and 5s reconnect loops.
    void onEventRef;
  }, []);
}
