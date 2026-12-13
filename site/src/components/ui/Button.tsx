"use client";

import Link from "next/link";
import { m, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";

const spring = { type: "spring", stiffness: 600, damping: 30 } as const;
const base = "group inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 disabled:opacity-50 disabled:pointer-events-none";
const variants = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "border border-divider-strong bg-surface text-text hover:bg-surface-2",
  quiet: "text-text hover:bg-surface-2",
};

export type Variant = keyof typeof variants;

function motionProps() {
  return { whileHover: { y: -1 }, whileTap: { scale: 0.97 }, transition: spring };
}

export function Button({ variant = "secondary", className = "", children, ...rest }: HTMLMotionProps<"button"> & { variant?: Variant; children: ReactNode }) {
  return (
    <m.button className={`${base} ${variants[variant]} ${className}`} {...motionProps()} {...rest}>
      {children}
    </m.button>
  );
}

const MotionLink = m.create(Link);

export function ButtonLink({ href, variant = "secondary", className = "", children, native = false, ...rest }: { href: string; variant?: Variant; className?: string; children: ReactNode; native?: boolean; "aria-label"?: string }) {
  const classes = `${base} ${variants[variant]} ${className}`;
  if (native) {
    return (
      <m.a href={href} className={classes} {...motionProps()} {...rest}>
        {children}
      </m.a>
    );
  }
  return (
    <MotionLink href={href} className={classes} {...motionProps()} {...rest}>
      {children}
    </MotionLink>
  );
}

export function Nudge({ children }: { children: ReactNode }) {
  return <span className="inline-flex transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none">{children}</span>;
}
