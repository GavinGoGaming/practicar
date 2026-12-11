"use client";

import { useEffect, useState } from "react";

/** null until the browser has answered, so mobile-only/desktop-only content never flashes. */
export function useIsMobile(query = "(max-width: 768px)"): boolean | null {
  const [mobile, setMobile] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return mobile;
}