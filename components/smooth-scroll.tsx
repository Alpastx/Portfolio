"use client";

import { ReactLenis, useLenis } from "lenis/react";
import { useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import "lenis/dist/lenis.css";

export function SmoothScroll() {
  const pathname = usePathname();
  const lenis = useLenis();
  const reduce = useReducedMotion() === true;
  const positions = useRef(new Map<string, number>());
  const popped = useRef(false);

  useEffect(() => {
    const onPop = () => {
      popped.current = true;
    };
    let settle = 0;
    const root = document.documentElement;
    const onScroll = () => {
      positions.current.set(window.location.pathname, window.scrollY);
      root.classList.add("is-scrolling");
      window.clearTimeout(settle);
      settle = window.setTimeout(() => root.classList.remove("is-scrolling"), 140);
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(settle);
      root.classList.remove("is-scrolling");
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (popped.current) {
      popped.current = false;
      const y = positions.current.get(pathname);
      if (y != null) lenis?.scrollTo(y, { immediate: true });
      return;
    }
    if (window.location.hash) return;
    lenis?.scrollTo(0, { immediate: true });
  }, [pathname, lenis]);

  return (
    <ReactLenis
      root
      options={{
        lerp: reduce ? 1 : 0.1,
        smoothWheel: !reduce,
        autoRaf: true,
        autoToggle: true,
        anchors: true,
        allowNestedScroll: true,
        naiveDimensions: true,
        stopInertiaOnNavigate: true,
      }}
    />
  );
}
