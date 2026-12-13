export function Mark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7" fill="var(--accent)" />
      <rect x="6" y="7" width="4" height="18" rx="1" fill="var(--bg)" />
      <rect x="14" y="7" width="4" height="18" rx="1" fill="var(--bg)" />
      <rect x="22" y="7" width="4" height="18" rx="1" fill="var(--bg)" opacity="0.55" />
      <rect x="4" y="13" width="24" height="2.5" rx="1.25" fill="var(--bg)" opacity="0.35" />
      <rect x="10.5" y="19" width="3" height="3" rx="0.6" fill="var(--focus)" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <Mark />
      <span className="font-display text-xl font-semibold tracking-tight text-text">FleetSim</span>
    </span>
  );
}
