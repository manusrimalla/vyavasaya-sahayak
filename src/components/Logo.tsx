export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <path d="M32 52V30" className="stroke-primary-foreground" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 34c-2-10-9-15-18-15 0 10 7 16 18 15z" className="fill-turmeric" />
      <path d="M32 28c1-9 8-14 17-14 0 9-6 15-17 14z" className="fill-primary-foreground" />
      <path d="M16 52h32" className="stroke-turmeric" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
