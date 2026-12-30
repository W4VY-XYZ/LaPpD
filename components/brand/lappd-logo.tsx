"use client";

import { useId } from "react";
import { motion } from "motion/react";

interface LappdMarkProps {
  size?: number;
  className?: string;
  framed?: boolean;
  animated?: boolean;
}

export function LappdMark({
  size = 28,
  className = "",
  framed = true,
  animated = true,
}: LappdMarkProps) {
  const gradId = useId();
  const innerGradId = useId();

  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="7"
          y1="6"
          x2="25"
          y2="25"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#A5B4FC" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient
          id={innerGradId}
          x1="13"
          y1="9"
          x2="22"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F4F4F5" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#A1A1AA" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {framed && (
        <rect
          x="0.75"
          y="0.75"
          width="30.5"
          height="30.5"
          rx="8.5"
          fill="#111114"
          stroke="#27272A"
          strokeWidth="1.2"
        />
      )}

      {/* Inner trailing lane — second competitor in the slipstream */}
      <path
        d="M14.2 8.8V16.8C14.2 18.6 15.6 20 17.4 20H21.2"
        stroke={`url(#${innerGradId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Outer overtaking track — sculptural L curve */}
      <path
        d="M8.8 7.5V18.2C8.8 22.1 11.9 25.2 15.8 25.2H22.2C24.2 25.2 25.6 23.8 25.6 21.8"
        stroke={`url(#${gradId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Verified leader dot — pulling ahead at the apex */}
      <circle cx="25.6" cy="17.2" r="2.35" fill="#10B981" />
    </svg>
  );

  if (!animated) {
    return svg;
  }

  return (
    <motion.span
      className="inline-flex shrink-0 items-center justify-center"
      whileHover={{ scale: 1.05, rotate: -2 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 360, damping: 22 }}
    >
      {svg}
    </motion.span>
  );
}

interface LappdLogoProps {
  size?: number;
  className?: string;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}

export function LappdLogo({
  size = 30,
  className = "",
  showWordmark = true,
  wordmarkClassName = "",
}: LappdLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LappdMark size={size} />
      {showWordmark && (
        <span
          className={`text-sm font-medium tracking-[0.18em] uppercase text-foreground ${wordmarkClassName}`}
        >
          Lappd
        </span>
      )}
    </span>
  );
}
