import { Link } from "@tanstack/react-router";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`font-display text-2xl font-semibold tracking-wide text-gold-gradient ${className}`}>
      SpellBound
    </Link>
  );
}
