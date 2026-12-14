import { useCoverUrl } from "@/hooks/use-book-data";

interface Props {
  title: string;
  subtitle?: string;
  author: string;
  color: string;
  imagePath: string | null;
  binding?: "hardcover" | "paperback";
  className?: string;
}

/** Front cover drawn from the book's saved cover settings. */
export function BookCover({ title, subtitle, author, color, imagePath, binding = "hardcover", className = "" }: Props) {
  const url = useCoverUrl(imagePath);
  return (
    <div
      className={`relative overflow-hidden ${binding === "hardcover" ? "rounded-r-md rounded-l-sm" : "rounded-r-sm"} shadow-book ${className}`}
      style={{ backgroundColor: color }}
    >
      {url && <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(0,0,0,.35) 0, rgba(255,255,255,.12) 4%, rgba(0,0,0,.08) 7%, transparent 12%)" }} />
      {binding === "hardcover" && <div className="absolute inset-2 rounded-sm border border-gold/40" />}
      <div className="relative flex h-full flex-col items-center justify-between px-[10%] py-[14%] text-center" style={{ color: "#f4ead2", textShadow: "0 1px 3px rgba(0,0,0,.5)" }}>
        <div>
          <div className="font-display text-[1.35em] font-semibold leading-tight">{title || "Untitled"}</div>
          {subtitle && <div className="mt-[0.4em] font-serif text-[0.7em] italic opacity-90">{subtitle}</div>}
        </div>
        <div className="font-display text-[0.75em] uppercase tracking-[0.2em] opacity-90">{author}</div>
      </div>
    </div>
  );
}
