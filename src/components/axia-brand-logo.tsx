"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

export interface AxiaBrandLogoProps {
  /**
   * - "mark": symbol icon only
   * - "lockup": symbol + AXIA LEGAL wordmark + optional subtitle
   * - "hero": large animated constellation emblem for the login portal
   */
  mode?: "mark" | "lockup" | "hero";
  /**
   * Size preset for mark/lockup modes
   */
  size?: "sm" | "md" | "lg";
  /**
   * Show Arabic/English legal OS subtitle in lockup mode
   */
  showSubtitle?: boolean;
  /**
   * Enable the hero entrance animation
   */
  animated?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    box: "size-8 rounded-lg",
    svg: "size-5",
    title: "text-sm",
    badge: "text-[9px] px-1.5 py-0.5",
    subtitle: "text-[9px]",
  },
  md: {
    box: "size-10 rounded-xl",
    svg: "size-6",
    title: "text-base",
    badge: "text-[10px] px-1.5 py-0.5",
    subtitle: "text-[10px]",
  },
  lg: {
    box: "size-12 rounded-2xl",
    svg: "size-7",
    title: "text-lg",
    badge: "text-[10px] px-2 py-0.5",
    subtitle: "text-[11px]",
  },
};

export function AxiaMark({ className = "size-6", size = 48 }: {
  className?: string;
  size?: number;
}) {
  return <Image src="/pwa/axia-onyx-192.png" alt="" width={size} height={size}
    unoptimized loading="eager" className={`object-contain rounded-[20%] ${className}`} />;
}

export function AxiaBrandLogo({
  mode = "lockup",
  size = "md",
  showSubtitle = true,
  animated: requestedAnimation = false,
  className = "",
}: AxiaBrandLogoProps) {
  const reducedMotion = useReducedMotion();
  const animated = requestedAnimation && !reducedMotion;
  const s = SIZE_MAP[size];

  if (mode === "mark") {
    return (
      <div
        className={`relative inline-grid place-items-center border border-[var(--axia-gold)]/30 bg-gradient-to-br from-[var(--axia-gold)]/20 via-[var(--axia-gold)]/5 to-transparent shadow-sm ${s.box} ${className}`}
      >
        <AxiaMark className={s.svg} />
      </div>
    );
  }

  if (mode === "hero") {
    return (
      <div data-axia-brand="hero" className={`relative inline-flex min-w-0 flex-col items-center select-none ${className}`}>
        {/* Ambient sovereign radial aura */}
        <div className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-tr from-[var(--axia-gold)]/25 via-amber-500/10 to-transparent blur-2xl" style={{ opacity: "var(--axia-logo-aura-opacity, 1)" }} />

        <div className="relative flex min-w-0 items-center gap-4">
          <motion.div
            initial={animated ? { scale: 0.92, opacity: 0 } : false}
            animate={animated ? { scale: 1, opacity: 1 } : undefined}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="relative grid size-16 place-items-center rounded-2xl border border-[var(--axia-gold)]/40 bg-gradient-to-br from-[var(--axia-gold)]/25 via-[var(--panel)] to-[var(--panel)] shadow-xl ring-1 ring-white/10"
          >
            {/* Corner constellation micro-dots */}
            <span className="absolute top-1.5 right-1.5 size-1 rounded-full bg-[var(--axia-gold-light)]/70" />
            <span className="absolute bottom-1.5 left-1.5 size-1 rounded-full bg-[var(--axia-gold-light)]/70" />
            <AxiaMark className="size-10" />
          </motion.div>

          <div className="min-w-0 text-right">
            <div className="flex items-center gap-2">
              <span data-brand-wordmark className="whitespace-nowrap text-2xl font-black tracking-tight text-[var(--text)]">
                AXIA <span className="text-[var(--axia-gold-light)]">LEGAL</span>
              </span>
              <span data-brand-badge className="rounded-full border border-[var(--axia-gold)]/35 bg-[var(--axia-gold)]/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[var(--axia-gold-light)]">
                OS v2.5
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">
              نظام التشغيل القضائي والذكاء الاصطناعي السيادي
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-axia-brand="lockup" className={`inline-flex min-w-0 items-center gap-3 select-none ${className}`}>
      <div
        className={`relative grid shrink-0 place-items-center border border-[var(--axia-gold)]/35 bg-gradient-to-br from-[var(--axia-gold)]/20 via-[var(--axia-gold)]/5 to-transparent shadow-sm transition-transform duration-300 group-hover:scale-[1.03] ${s.box}`}
      >
        <AxiaMark className={s.svg} />
      </div>

      <div className="min-w-0 text-right leading-tight">
        <div className="flex items-center gap-1.5">
          <span data-brand-wordmark className={`whitespace-nowrap font-extrabold tracking-tight text-[var(--text)] ${s.title}`}>
            AXIA <span className="text-[var(--axia-gold-light)]">Legal</span>
          </span>
          <span data-brand-badge
            className={`rounded-md border border-[var(--axia-gold)]/30 bg-[var(--axia-gold)]/12 font-mono font-bold text-[var(--axia-gold-light)] ${s.badge}`}
          >
            OS
          </span>
        </div>
        {showSubtitle && (
          <span
            className={`mt-0.5 block font-mono tracking-wide text-[var(--text-muted)] ${s.subtitle}`}
          >
            Egyptian Legal Practice &amp; Intelligence OS
          </span>
        )}
      </div>
    </div>
  );
}
