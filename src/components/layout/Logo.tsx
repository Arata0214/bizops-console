export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#fff" />
      <path d="M9 10.5h8.5a3.5 3.5 0 0 1 0 7H9z" fill="#111113" />
      <path d="M9 17.5h9.5a3.5 3.5 0 0 1 0 7H9z" fill="#111113" opacity=".55" />
      <circle cx="23.5" cy="10.5" r="2" fill="#2563eb" />
    </svg>
  );
}
