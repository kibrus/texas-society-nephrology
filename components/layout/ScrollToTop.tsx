"use client";

import { useEffect } from "react";

// A redirect out of a long form keeps the old scroll position, which can drop
// people in the middle of the next step. Render this on that next page.
export function ScrollToTop() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return null;
}
