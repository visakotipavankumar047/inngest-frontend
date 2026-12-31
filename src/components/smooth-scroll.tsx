"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.0,
      smoothWheel: true,
      autoResize: true,
      // Let inner scrollable areas (sidebars, modals, drawers, code blocks) scroll natively
      prevent: (node) => {
        let el: HTMLElement | null = node;
        while (el && el !== document.body) {
          const style = window.getComputedStyle(el);
          const overflowsY =
            (style.overflowY === "auto" || style.overflowY === "scroll") &&
            el.scrollHeight > el.clientHeight;
          if (overflowsY) return true;
          el = el.parentElement;
        }
        return false;
      },
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Recalculate scroll limits whenever async data changes page height
    const observer = new ResizeObserver(() => {
      lenis.resize();
      ScrollTrigger.refresh();
    });
    observer.observe(document.body);

    return () => {
      observer.disconnect();
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Reset scroll to top and recalc height on every route change
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    lenis.scrollTo(0, { immediate: true });
    lenis.resize();
    ScrollTrigger.refresh();
  }, [pathname]);

  return null;
}
