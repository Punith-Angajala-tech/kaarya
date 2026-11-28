export function KaryaMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path d="M9 23V9M9 16l9-7M12.5 13.5L21 23" className="stroke-primary-foreground" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="23.5" cy="10" r="2.5" className="fill-accent" />
    </svg>
  );
}

export function KaryaWordmark() {
  return (
    <span className="flex items-center gap-2">
      <KaryaMark />
      <span className="font-display text-xl font-extrabold tracking-tight">KARYA</span>
    </span>
  );
}
